# Final-Year Viva & Technical Interview Defense Guide

This guide prepares you for common, challenging, and domain-specific questions asked by university professors, project evaluators, and interviewers.

---

## 1. Project Overview & Motivation

### Q1: What is the objective of this project?
**Answer**:
"The goal of this project is to build an end-to-end, clinically viable AI diagnostic decision-support system for breast cancer detection. Using digitized fine needle aspirate (FNA) biometric data, the system predicts whether a mass is Benign or Malignant with 98.25% test accuracy and 97.67% sensitivity, provides probabilistic risk stratification, and serves real-time inferences through a high-performance FastAPI microservice coupled with an intuitive, accessible clinical dashboard."

### Q2: Why is automated screening important in breast cancer?
**Answer**:
"Breast cancer is one of the leading causes of oncological mortality among women worldwide. Early detection dramatically improves 5-year survival rates (over 99% for localized stage 1 tumors). Biopsy and FNA image analysis can be subject to inter-observer variability among pathologists. An AI decision-support system reduces diagnostic latency, provides a second opinion to minimize false negatives, and prioritizes urgent cases in high-throughput clinical workflows."

---

## 2. Dataset & Preprocessing

### Q3: What dataset did you use and what are its features?
**Answer**:
"We utilized the Wisconsin Diagnostic Breast Cancer (WDBC) benchmark dataset from the UCI Machine Learning Repository, comprising 569 patient samples. Each sample contains 30 continuous features computed from digitized cell nucleus images across 10 characteristics: radius, texture, perimeter, area, smoothness, compactness, concavity, concave points, symmetry, and fractal dimension. For each characteristic, the mean, standard error (SE), and worst (largest value) are measured."

### Q4: How did you prevent data leakage during preprocessing?
**Answer**:
"A common pitfall in machine learning is applying scaling or imputation across the entire dataset prior to splitting. In our pipeline, we strictly performed an 80/20 stratified train-test split first. The `StandardScaler` and `SimpleImputer` were fitted **only on the training split**, and then transformed onto both the train and test partitions. This strictly prevents distribution information from the test set leaking into the training phase."

---

## 3. Modeling, Benchmarks & Deep Learning

### Q5: Why did you choose Extra Trees as the primary model over standard Random Forest or Neural Networks?
**Answer**:
"We systematically benchmarked 6 architectures: Logistic Regression, Support Vector Machines (RBF), Random Forest, Gradient Boosting, Extra Trees, and a Deep Learning PyTorch MLP.
While Random Forest constructs decision trees with optimal bootstrap splits, Extra Trees (Extremely Randomized Trees) randomizes cut-point thresholds across attributes. On tabular biomedical data of moderate sample size (n=569), this extra variance reduction led to higher generalization performance:
- Extra Trees achieved **98.25% test accuracy**, **0.9987 ROC-AUC**, and **97.67% Sensitivity**.
- Neural networks achieved 97.37% accuracy but require substantially higher compute and have less direct feature interpretability compared to tree ensemble impurity metrics."

### Q6: Can you explain your Deep Learning architecture?
**Answer**:
"We implemented a 3-layer Multi-Layer Perceptron (MLP) in PyTorch (`30 -> 64 -> 32 -> 1`). Key architecture choices include:
1. **Batch Normalization** after each hidden linear layer to stabilize gradient flow and accelerate convergence.
2. **Dropout (0.3 and 0.2)** to prevent overfitting given the dataset dimensions.
3. **Binary Cross-Entropy Loss (`BCELoss`)** paired with a sigmoid output layer for probability calibration.
4. **Adam Optimizer** with a learning rate of 0.001 and weight decay regularization of `1e-4`."

### Q7: Between Precision and Recall, which metric matters most in this domain?
**Answer**:
"**Recall (Sensitivity)** is paramount in clinical oncology screening. Recall measures the proportion of actual malignant cases correctly flagged by the model:
$$\\text{Recall} = \\frac{TP}{TP + FN}$$
A False Negative means a patient with malignant cancer is told they are healthy and sent home without treatment, which can be fatal. A False Positive results in a confirmatory repeat biopsy. Therefore, our model optimizes for high sensitivity (achieving 97.67% recall with only 1 false negative out of 43 malignant test cases)."

---

## 4. Software Architecture & Deployment

### Q8: How is the system architected from a software engineering perspective?
**Answer**:
"We adopted a clean, decoupled client-server architecture:
1. **ML Serving Tier**: FastAPI with asynchronous endpoints, Pydantic v2 data validation schemas, automated OpenAPI documentation (`/docs`), and sub-15ms inference latency.
2. **Frontend Tier**: React 18 with Vite, TailwindCSS, and Radix UI components for high accessibility, responsiveness, and dark-mode clinical styling.
3. **Database & Auth Tier**: Supabase PostgreSQL with Row Level Security (RLS) policies guaranteeing that patient records are isolated per clinician user.
4. **Resilience**: The frontend implements graceful degradation: if database keys are unconfigured, real-time diagnostic evaluation continues functioning seamlessly via the local REST API."

### Q9: What are the primary features influencing the model's decision?
**Answer**:
"Based on ensemble feature importances:
1. `worst_concave_points` (severity of indentations on cell nucleus contour)
2. `worst_area` & `worst_radius` (overall size of the mass)
3. `mean_concave_points`
4. `worst_perimeter`
This aligns directly with clinical pathology: malignant tumors exhibit nuclear pleomorphism, irregular boundaries, and excessive nuclear volume."

---

## 5. Future Enhancements
- Integration with multimodal Convolutional Neural Networks (Vision Transformers or ResNet-50) directly analyzing raw mammography or histopathological whole slide images (WSI).
- Explainable AI (XAI) using SHAP (SHapley Additive exPlanations) or LIME waterfall plots directly rendered on the frontend for each individual patient prediction.
- Federated learning to allow hospitals to collaboratively train models without sharing sensitive raw patient data.
