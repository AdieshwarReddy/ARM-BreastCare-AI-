import io
import uuid
from datetime import datetime, timezone
from typing import Dict, Any, List
from reportlab.lib import colors
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle

from app.core.config import settings
from app.services.batch_service import build_safe_csv
from app.services.ml_service import RESEARCH_DISCLAIMER


def generate_single_csv_report(pred: Dict[str, Any]) -> str:
    report_id = f"ARM-RPT-{str(uuid.uuid4())[:8].upper()}"
    headers = ["field", "value"]
    rows = [
        ["report_id", report_id],
        ["generated_at_utc", datetime.now(timezone.utc).isoformat()],
        ["platform", f"{settings.PROJECT_NAME} v{settings.VERSION}"],
        ["dataset_source", "Wisconsin Diagnostic Breast Cancer (WDBC)"],
        ["sample_reference", pred.get("sample_reference") or "Manual / Custom Research Input"],
        ["model_name", pred.get("model_name", "")],
        ["model_version", pred.get("model_version", "")],
        ["predicted_benchmark_class", pred.get("predicted_benchmark_class", f"Predicted benchmark class: {pred.get('prediction', '')}")],
        ["model_score", pred.get("model_score", pred.get("probability", ""))],
        ["score_band", pred.get("risk_level", "")],
        ["disclaimer", RESEARCH_DISCLAIMER],
    ]
    for feat_name, val in (pred.get("input_features") or {}).items():
        rows.append([f"feature_{feat_name}", val])
    return build_safe_csv(headers, rows)


def generate_research_pdf(
    report_type: str,
    prediction_result: Dict[str, Any] | None = None,
    batch_result: Dict[str, Any] | None = None,
) -> tuple[bytes, str]:
    """
    Generates an educational AI research report PDF using ReportLab.
    Explicitly avoids clinical/hospital report formatting or doctor signatures.
    """
    report_id = f"ARM-RPT-{str(uuid.uuid4())[:8].upper()}"
    generated_at = datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S UTC")

    buf = io.BytesIO()
    doc = SimpleDocTemplate(
        buf,
        pagesize=letter,
        rightMargin=0.65 * inch,
        leftMargin=0.65 * inch,
        topMargin=0.65 * inch,
        bottomMargin=0.65 * inch,
    )

    styles = getSampleStyleSheet()
    navy = colors.HexColor("#102A43")
    rose = colors.HexColor("#E78AAE")
    teal = colors.HexColor("#328A85")
    light_rose = colors.HexColor("#FFF1F5")
    slate = colors.HexColor("#475569")

    title_style = ParagraphStyle(
        "ARMTitle", parent=styles["Heading1"], fontSize=18, textColor=navy, spaceAfter=4
    )
    subtitle_style = ParagraphStyle(
        "ARMSubtitle", parent=styles["Normal"], fontSize=10, textColor=teal, spaceAfter=10
    )
    section_style = ParagraphStyle(
        "ARMSection", parent=styles["Heading2"], fontSize=12, textColor=navy, spaceBefore=10, spaceAfter=6
    )
    body_style = ParagraphStyle(
        "ARMBody", parent=styles["Normal"], fontSize=9, textColor=colors.HexColor("#1E293B"), leading=13
    )
    disclaimer_style = ParagraphStyle(
        "ARMDisclaimer", parent=styles["Normal"], fontSize=8.5, textColor=navy, leading=12
    )

    story: List[Any] = []
    story.append(Paragraph(f"{settings.PROJECT_NAME} — Educational Research Report", title_style))
    story.append(Paragraph(f"{settings.PROJECT_SUBTITLE} | {settings.PROJECT_TAGLINE}", subtitle_style))

    # Disclaimer Box at top
    disclaimer_table = Table(
        [[Paragraph(f"<b>IMPORTANT RESEARCH DISCLAIMER:</b> {RESEARCH_DISCLAIMER}", disclaimer_style)]],
        colWidths=[7.2 * inch],
    )
    disclaimer_table.setStyle(TableStyle([
        ("BACKGROUND", (0, 0), (-1, -1), light_rose),
        ("BOX", (0, 0), (-1, -1), 1, rose),
        ("TOPPADDING", (0, 0), (-1, -1), 8),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 8),
        ("LEFTPADDING", (0, 0), (-1, -1), 10),
        ("RIGHTPADDING", (0, 0), (-1, -1), 10),
    ]))
    story.append(disclaimer_table)
    story.append(Spacer(1, 10))

    if report_type == "single" and prediction_result:
        meta_rows = [
            ["Report ID", report_id, "Generated (UTC)", generated_at],
            ["Model", prediction_result.get("model_name", "N/A"), "Model Version", f"v{prediction_result.get('model_version', settings.VERSION)}"],
            ["Dataset Source", "UCI WDBC (569 samples, 30 features)", "Sample Reference", prediction_result.get("sample_reference") or "Custom Research Vector"],
            ["Research Output", prediction_result.get("predicted_benchmark_class", prediction_result.get("prediction", "N/A")), "Model Score (Malignant)", str(prediction_result.get("model_score", prediction_result.get("probability", "N/A")))],
            ["Score Band", prediction_result.get("risk_level", "N/A"), "XAI Method", prediction_result.get("explanation_method", "N/A")],
        ]
        meta_table = Table(meta_rows, colWidths=[1.35 * inch, 2.25 * inch, 1.45 * inch, 2.15 * inch])
        meta_table.setStyle(TableStyle([
            ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
            ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#F1F5F9")),
            ("BACKGROUND", (2, 0), (2, -1), colors.HexColor("#F1F5F9")),
            ("FONTSIZE", (0, 0), (-1, -1), 8.5),
            ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
            ("FONTNAME", (2, 0), (2, -1), "Helvetica-Bold"),
            ("VALIGN", (0, 0), (-1, -1), "MIDDLE"),
            ("TOPPADDING", (0, 0), (-1, -1), 5),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
        ]))
        story.append(meta_table)

        # Top feature contributions
        contribs = prediction_result.get("top_contributing_features") or []
        if contribs:
            story.append(Paragraph("Top Local Feature Contributions (Model Behavior)", section_style))
            c_rows = [["Feature", "Observed Value", "Signed Contribution", "Direction"]]
            for c in contribs[:8]:
                c_val = c.get("contribution", c.get("importance", 0.0))
                direction = "Increases Malignant Score" if c.get("direction") == "increases_malignant" else "Supports Benign Score"
                c_rows.append([
                    c.get("label", c.get("feature", "")),
                    f"{float(c.get('value', 0.0)):.4f}",
                    f"{float(c_val):+.5f}",
                    direction,
                ])
            c_table = Table(c_rows, colWidths=[2.3 * inch, 1.3 * inch, 1.5 * inch, 2.1 * inch])
            c_table.setStyle(TableStyle([
                ("BACKGROUND", (0, 0), (-1, 0), navy),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 8.5),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
                ("TOPPADDING", (0, 0), (-1, -1), 4),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 4),
            ]))
            story.append(c_table)

        # Benchmark metrics
        bm = prediction_result.get("benchmark_metrics") or {}
        if bm:
            story.append(Paragraph("Model Held-Out Benchmark Metrics (114 WDBC Test Samples)", section_style))
            bm_rows = [[
                f"Accuracy: {bm.get('accuracy', 'N/A')}",
                f"Sensitivity: {bm.get('recall', 'N/A')}",
                f"Specificity: {bm.get('specificity', 'N/A')}",
                f"ROC-AUC: {bm.get('roc_auc', 'N/A')}",
                f"Brier: {bm.get('brier_score', 'N/A')}",
            ]]
            bm_table = Table(bm_rows, colWidths=[1.44 * inch] * 5)
            bm_table.setStyle(TableStyle([
                ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
                ("BACKGROUND", (0, 0), (-1, -1), colors.HexColor("#F8FAFC")),
                ("FONTSIZE", (0, 0), (-1, -1), 8.5),
                ("ALIGN", (0, 0), (-1, -1), "CENTER"),
                ("TOPPADDING", (0, 0), (-1, -1), 5),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
            ]))
            story.append(bm_table)

        # Input Feature Summary (compact 2-column table of all 30 features)
        feats = prediction_result.get("input_features") or {}
        if feats:
            story.append(Paragraph("Input FNA Morphology Summary (30 Features)", section_style))
            items = list(feats.items())
            f_rows = [["Feature", "Value", "Feature", "Value"]]
            half = (len(items) + 1) // 2
            for i in range(half):
                k1, v1 = items[i]
                if i + half < len(items):
                    k2, v2 = items[i + half]
                    f_rows.append([k1, f"{float(v1):.5g}", k2, f"{float(v2):.5g}"])
                else:
                    f_rows.append([k1, f"{float(v1):.5g}", "", ""])
            f_table = Table(f_rows, colWidths=[2.3 * inch, 1.3 * inch, 2.3 * inch, 1.3 * inch])
            f_table.setStyle(TableStyle([
                ("BACKGROUND", (0, 0), (-1, 0), teal),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 7.5),
                ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#E2E8F0")),
                ("TOPPADDING", (0, 0), (-1, -1), 2.5),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 2.5),
            ]))
            story.append(f_table)

    elif report_type == "batch" and batch_result:
        summary = batch_result.get("summary") or {}
        meta_rows = [
            ["Report ID", report_id, "Generated (UTC)", generated_at],
            ["Source File", str(batch_result.get("filename", "batch.csv")), "Model", f"{batch_result.get('model_name', 'N/A')} v{batch_result.get('model_version', settings.VERSION)}"],
            ["Total Rows", str(batch_result.get("total_rows", 0)), "Valid / Invalid Rows", f"{batch_result.get('valid_rows', 0)} / {batch_result.get('invalid_rows', 0)}"],
            ["Predicted Benign", str(summary.get("benign_count", 0)), "Predicted Malignant", str(summary.get("malignant_count", 0))],
        ]
        meta_table = Table(meta_rows, colWidths=[1.35 * inch, 2.25 * inch, 1.45 * inch, 2.15 * inch])
        meta_table.setStyle(TableStyle([
            ("GRID", (0, 0), (-1, -1), 0.5, colors.HexColor("#CBD5E1")),
            ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#F1F5F9")),
            ("BACKGROUND", (2, 0), (2, -1), colors.HexColor("#F1F5F9")),
            ("FONTSIZE", (0, 0), (-1, -1), 8.5),
            ("FONTNAME", (0, 0), (0, -1), "Helvetica-Bold"),
            ("FONTNAME", (2, 0), (2, -1), "Helvetica-Bold"),
            ("TOPPADDING", (0, 0), (-1, -1), 5),
            ("BOTTOMPADDING", (0, 0), (-1, -1), 5),
        ]))
        story.append(meta_table)

        rows_list = (batch_result.get("results") or [])[:40]
        if rows_list:
            story.append(Paragraph("Batch Experiment Sample Results (First 40 Rows)", section_style))
            b_rows = [["Row", "Sample ID", "Status", "Predicted Research Class", "Score", "Band"]]
            for r in rows_list:
                b_rows.append([
                    str(r.get("row_number", "")),
                    str(r.get("sample_id", ""))[:22],
                    str(r.get("status", "")),
                    str(r.get("prediction") or r.get("error") or "-")[:28],
                    f"{r['model_score']:.4f}" if r.get("model_score") is not None else "-",
                    str(r.get("risk_level") or "-"),
                ])
            b_table = Table(b_rows, colWidths=[0.5 * inch, 1.5 * inch, 0.7 * inch, 2.5 * inch, 0.9 * inch, 1.1 * inch])
            b_table.setStyle(TableStyle([
                ("BACKGROUND", (0, 0), (-1, 0), navy),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTNAME", (0, 0), (-1, 0), "Helvetica-Bold"),
                ("FONTSIZE", (0, 0), (-1, -1), 8),
                ("GRID", (0, 0), (-1, -1), 0.4, colors.HexColor("#CBD5E1")),
                ("TOPPADDING", (0, 0), (-1, -1), 3),
                ("BOTTOMPADDING", (0, 0), (-1, -1), 3),
            ]))
            story.append(b_table)
    else:
        raise ValueError("Invalid report payload. Provide prediction_result or batch_result.")

    story.append(Spacer(1, 10))
    story.append(Paragraph(
        "<b>Research Limitations:</b> Models are trained on 569 historical FNA records from UCI WDBC (1995) "
        "without external hospital validation, demographics, or clinical follow-up. Feature attributions explain "
        "statistical model behavior and do not establish biological causation.",
        ParagraphStyle("ARMLim", parent=body_style, textColor=slate, fontSize=8),
    ))

    doc.build(story)
    return buf.getvalue(), report_id
