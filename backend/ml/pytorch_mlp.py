"""
ARM BreastCare AI — PyTorch Tabular Multilayer Perceptron (MLP) Classifier.
Provides a genuine PyTorch nn.Module with BatchNorm, Dropout, AdamW, ReduceLROnPlateau,
early stopping, training curve recording, checkpoint persistence, and an optional
lightweight NumPy inference fallback when PyTorch is absent in constrained runtime containers.
"""

import os
import time
from typing import Tuple, Dict, Any, Optional, List
import numpy as np
from sklearn.base import BaseEstimator, ClassifierMixin
from sklearn.model_selection import train_test_split

try:
    import torch
    import torch.nn as nn
    from torch.utils.data import TensorDataset, DataLoader
    TORCH_AVAILABLE = True
except ImportError:
    torch = None
    nn = None
    TORCH_AVAILABLE = False


if TORCH_AVAILABLE:
    class BreastCancerMLP(nn.Module):
        """3-layer tabular MLP for 30-feature binary classification."""

        def __init__(
            self,
            input_dim: int = 30,
            hidden_dims: Tuple[int, int] = (64, 32),
            dropout_rates: Tuple[float, float] = (0.30, 0.20),
        ):
            super().__init__()
            h1, h2 = hidden_dims
            d1, d2 = dropout_rates
            self.net = nn.Sequential(
                nn.Linear(input_dim, h1),
                nn.BatchNorm1d(h1),
                nn.ReLU(),
                nn.Dropout(d1),
                nn.Linear(h1, h2),
                nn.BatchNorm1d(h2),
                nn.ReLU(),
                nn.Dropout(d2),
                nn.Linear(h2, 1),
            )

        def forward(self, x: "torch.Tensor") -> "torch.Tensor":
            return self.net(x).squeeze(-1)


class PyTorchMLPClassifier(BaseEstimator, ClassifierMixin):
    """
    Scikit-Learn compatible wrapper around BreastCancerMLP.
    Records training/validation loss, validation accuracy, and learning rate history,
    supports early stopping, and exports pure-NumPy inference weights alongside .pt checkpoints.
    """

    def __init__(
        self,
        input_dim: int = 30,
        hidden_dims: Tuple[int, int] = (64, 32),
        dropout_rates: Tuple[float, float] = (0.30, 0.20),
        lr: float = 1e-3,
        weight_decay: float = 1e-4,
        batch_size: int = 32,
        max_epochs: int = 120,
        patience: int = 18,
        val_fraction: float = 0.20,
        random_state: int = 42,
    ):
        self.input_dim = input_dim
        self.hidden_dims = hidden_dims
        self.dropout_rates = dropout_rates
        self.lr = lr
        self.weight_decay = weight_decay
        self.batch_size = batch_size
        self.max_epochs = max_epochs
        self.patience = patience
        self.val_fraction = val_fraction
        self.random_state = random_state

        self.classes_ = np.array([0, 1])
        self.history_: Dict[str, List[float]] = {}
        self.training_metadata_: Dict[str, Any] = {}
        self.numpy_weights_: Optional[Dict[str, np.ndarray]] = None
        self._model_state_dict: Optional[Dict[str, Any]] = None

    def _set_seeds(self) -> None:
        np.random.seed(self.random_state)
        if TORCH_AVAILABLE:
            torch.manual_seed(self.random_state)

    def _build_torch_model(self) -> "BreastCancerMLP":
        if not TORCH_AVAILABLE:
            raise RuntimeError("PyTorch is required to build/train BreastCancerMLP.")
        return BreastCancerMLP(
            input_dim=self.input_dim,
            hidden_dims=self.hidden_dims,
            dropout_rates=self.dropout_rates,
        )

    def fit(self, X: np.ndarray, y: np.ndarray) -> "PyTorchMLPClassifier":
        if not TORCH_AVAILABLE:
            raise RuntimeError("PyTorch is not installed in this environment.")

        self._set_seeds()
        X_arr = np.asarray(X, dtype=np.float32)
        y_arr = np.asarray(y, dtype=np.float32)
        self.classes_ = np.array([0, 1])

        # Internal validation split strictly within the provided training fold
        X_tr, X_val, y_tr, y_val = train_test_split(
            X_arr,
            y_arr,
            test_size=self.val_fraction,
            random_state=self.random_state,
            stratify=y_arr.astype(int),
        )

        train_ds_x = torch.from_numpy(X_tr)
        train_ds_y = torch.from_numpy(y_tr)
        n_train = train_ds_x.shape[0]

        X_val_t = torch.from_numpy(X_val)
        y_val_t = torch.from_numpy(y_val)

        model = self._build_torch_model()
        criterion = nn.BCEWithLogitsLoss()
        optimizer = torch.optim.AdamW(model.parameters(), lr=self.lr, weight_decay=self.weight_decay)
        scheduler = torch.optim.lr_scheduler.ReduceLROnPlateau(
            optimizer, mode="min", factor=0.5, patience=6, min_lr=1e-5
        )

        history: Dict[str, List[float]] = {
            "epoch": [],
            "train_loss": [],
            "val_loss": [],
            "train_accuracy": [],
            "val_accuracy": [],
            "learning_rate": [],
        }

        best_val_loss = float("inf")
        best_state = None
        best_epoch = 1
        no_improve = 0
        start_time = time.perf_counter()

        for epoch in range(1, self.max_epochs + 1):
            model.train()
            epoch_loss = 0.0
            correct_tr = 0
            total_tr = 0

            perm = torch.randperm(n_train)
            for start in range(0, n_train, self.batch_size):
                idx = perm[start:start + self.batch_size]
                if idx.numel() < 2:
                    continue
                bx = train_ds_x[idx]
                by = train_ds_y[idx]
                optimizer.zero_grad()
                logits = model(bx)
                loss = criterion(logits, by)
                loss.backward()
                optimizer.step()

                epoch_loss += float(loss.item()) * bx.size(0)
                preds = (torch.sigmoid(logits) >= 0.5).float()
                correct_tr += int((preds == by).sum().item())
                total_tr += int(bx.size(0))

            train_loss = epoch_loss / max(total_tr, 1)
            train_acc = correct_tr / max(total_tr, 1)

            model.eval()
            with torch.no_grad():
                val_logits = model(X_val_t)
                val_loss = float(criterion(val_logits, y_val_t).item())
                val_probs = torch.sigmoid(val_logits)
                val_preds = (val_probs >= 0.5).float()
                val_acc = float((val_preds == y_val_t).float().mean().item())

            current_lr = float(optimizer.param_groups[0]["lr"])
            scheduler.step(val_loss)

            history["epoch"].append(epoch)
            history["train_loss"].append(round(train_loss, 6))
            history["val_loss"].append(round(val_loss, 6))
            history["train_accuracy"].append(round(train_acc, 4))
            history["val_accuracy"].append(round(val_acc, 4))
            history["learning_rate"].append(round(current_lr, 7))

            if val_loss < best_val_loss - 1e-4:
                best_val_loss = val_loss
                best_epoch = epoch
                best_state = {k: v.detach().cpu().clone() for k, v in model.state_dict().items()}
                no_improve = 0
            else:
                no_improve += 1
                if no_improve >= self.patience:
                    break

        duration = time.perf_counter() - start_time
        if best_state is not None:
            model.load_state_dict(best_state)

        model.eval()
        self._model_state_dict = {k: v.detach().cpu() for k, v in model.state_dict().items()}
        self.numpy_weights_ = self._extract_numpy_weights(model)
        self.history_ = history

        total_params = sum(p.numel() for p in model.parameters())
        trainable_params = sum(p.numel() for p in model.parameters() if p.requires_grad)

        self.training_metadata_ = {
            "architecture": f"Linear({self.input_dim}->{self.hidden_dims[0]}) -> BatchNorm1d -> ReLU -> Dropout({self.dropout_rates[0]}) -> Linear({self.hidden_dims[0]}->{self.hidden_dims[1]}) -> BatchNorm1d -> ReLU -> Dropout({self.dropout_rates[1]}) -> Linear({self.hidden_dims[1]}->1)",
            "input_dim": self.input_dim,
            "hidden_layers": list(self.hidden_dims),
            "output_dim": 1,
            "activations": ["ReLU", "ReLU", "Sigmoid (at inference)"],
            "loss_function": "BCEWithLogitsLoss",
            "optimizer": "AdamW",
            "initial_learning_rate": self.lr,
            "weight_decay": self.weight_decay,
            "lr_scheduler": "ReduceLROnPlateau(factor=0.5, patience=6)",
            "batch_size": self.batch_size,
            "max_epochs": self.max_epochs,
            "epochs_ran": len(history["epoch"]),
            "early_stopping_patience": self.patience,
            "best_checkpoint_epoch": best_epoch,
            "best_val_loss": round(best_val_loss, 6),
            "dropout_rates": list(self.dropout_rates),
            "parameter_count": int(total_params),
            "trainable_parameters": int(trainable_params),
            "training_duration_sec": round(duration, 4),
            "validation_split_fraction": self.val_fraction,
        }
        return self

    def _extract_numpy_weights(self, model: "BreastCancerMLP") -> Dict[str, np.ndarray]:
        sd = model.state_dict()
        return {k: v.detach().cpu().numpy().astype(np.float64) for k, v in sd.items()}

    def get_torch_model(self) -> "BreastCancerMLP":
        if not TORCH_AVAILABLE:
            raise RuntimeError("PyTorch is not available.")
        if self._model_state_dict is None:
            raise RuntimeError("Model has not been fitted yet.")
        model = self._build_torch_model()
        model.load_state_dict(self._model_state_dict)
        model.eval()
        return model

    def save_checkpoint(self, pt_path: str, npz_path: Optional[str] = None) -> None:
        os.makedirs(os.path.dirname(pt_path), exist_ok=True)
        if TORCH_AVAILABLE and self._model_state_dict is not None:
            torch.save(
                {
                    "state_dict": self._model_state_dict,
                    "config": {
                        "input_dim": self.input_dim,
                        "hidden_dims": self.hidden_dims,
                        "dropout_rates": self.dropout_rates,
                    },
                    "training_metadata": self.training_metadata_,
                    "history": self.history_,
                },
                pt_path,
            )
        if npz_path and self.numpy_weights_ is not None:
            np.savez(npz_path, **self.numpy_weights_)

    def _forward_numpy(self, X: np.ndarray) -> np.ndarray:
        if self.numpy_weights_ is None:
            raise RuntimeError("No trained weights loaded.")
        w = self.numpy_weights_
        x = np.asarray(X, dtype=np.float64)

        # Layer 1: Linear -> BatchNorm1d -> ReLU
        x = x @ w["net.0.weight"].T + w["net.0.bias"]
        x = (x - w["net.1.running_mean"]) / np.sqrt(w["net.1.running_var"] + 1e-5)
        x = x * w["net.1.weight"] + w["net.1.bias"]
        x = np.maximum(x, 0.0)

        # Layer 2: Linear -> BatchNorm1d -> ReLU
        x = x @ w["net.4.weight"].T + w["net.4.bias"]
        x = (x - w["net.5.running_mean"]) / np.sqrt(w["net.5.running_var"] + 1e-5)
        x = x * w["net.5.weight"] + w["net.5.bias"]
        x = np.maximum(x, 0.0)

        # Output Linear -> Sigmoid
        logits = (x @ w["net.8.weight"].T + w["net.8.bias"]).reshape(-1)
        probs = 1.0 / (1.0 + np.exp(-np.clip(logits, -50.0, 50.0)))
        return probs

    def predict_proba(self, X: np.ndarray) -> np.ndarray:
        X_arr = np.asarray(X, dtype=np.float32)
        if TORCH_AVAILABLE and self._model_state_dict is not None:
            model = self.get_torch_model()
            with torch.no_grad():
                logits = model(torch.from_numpy(X_arr))
                probs_pos = torch.sigmoid(logits).cpu().numpy().astype(np.float64)
        else:
            probs_pos = self._forward_numpy(X_arr)
        probs_pos = np.clip(probs_pos, 1e-7, 1.0 - 1e-7)
        return np.column_stack([1.0 - probs_pos, probs_pos])

    def predict(self, X: np.ndarray) -> np.ndarray:
        proba = self.predict_proba(X)[:, 1]
        return (proba >= 0.5).astype(int)
