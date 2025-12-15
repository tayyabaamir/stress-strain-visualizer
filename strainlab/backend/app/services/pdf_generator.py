"""
PDF Generator Service - Generate PDF reports for stress-strain analysis
"""
import io
from typing import Dict, Any, List, Optional
from pathlib import Path
from datetime import datetime

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4, letter
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch, mm
from reportlab.platypus import (
    SimpleDocTemplate, 
    Paragraph, 
    Spacer, 
    Table, 
    TableStyle,
    Image,
    PageBreak,
    HRFlowable
)
from reportlab.lib.enums import TA_CENTER, TA_LEFT, TA_RIGHT

import plotly.graph_objects as go
import numpy as np


class PDFGenerator:
    """Service for generating PDF reports"""
    
    @staticmethod
    def create_stress_strain_plot(
        original_strain: List[float],
        original_stress: List[float],
        interpolated_strain: Optional[List[float]] = None,
        interpolated_stress: Optional[List[float]] = None,
        yield_point: Optional[tuple] = None,
        offset_line: Optional[Dict[str, List[float]]] = None,
        linear_fit: Optional[Dict[str, List[float]]] = None,
        title: str = "Stress-Strain Curve"
    ) -> bytes:
        """
        Create a stress-strain plot image
        Returns PNG bytes
        """
        fig = go.Figure()
        
        # Original data points
        fig.add_trace(go.Scatter(
            x=original_strain,
            y=original_stress,
            mode='markers',
            name='Experimental Data',
            marker=dict(size=6, color='#3B82F6')
        ))
        
        # Interpolated curve
        if interpolated_strain and interpolated_stress:
            fig.add_trace(go.Scatter(
                x=interpolated_strain,
                y=interpolated_stress,
                mode='lines',
                name='Interpolated Curve',
                line=dict(color='#10B981', width=2)
            ))
        
        # Linear fit line
        if linear_fit:
            fig.add_trace(go.Scatter(
                x=linear_fit['strain'],
                y=linear_fit['stress'],
                mode='lines',
                name='Linear Fit (E)',
                line=dict(color='#F59E0B', width=2, dash='dash')
            ))
        
        # Offset line
        if offset_line:
            fig.add_trace(go.Scatter(
                x=offset_line['strain'],
                y=offset_line['stress'],
                mode='lines',
                name='0.2% Offset',
                line=dict(color='#EF4444', width=1.5, dash='dot')
            ))
        
        # Yield point marker
        if yield_point:
            fig.add_trace(go.Scatter(
                x=[yield_point[0]],
                y=[yield_point[1]],
                mode='markers',
                name='Yield Point',
                marker=dict(size=12, color='#EF4444', symbol='x')
            ))
        
        fig.update_layout(
            title=title,
            xaxis_title='Strain (mm/mm)',
            yaxis_title='Stress (MPa)',
            template='plotly_white',
            width=700,
            height=500,
            legend=dict(
                yanchor="top",
                y=0.99,
                xanchor="left",
                x=0.01
            )
        )
        
        # Export to PNG
        img_bytes = fig.to_image(format='png', scale=2)
        return img_bytes
    
    @classmethod
    def generate_report(
        cls,
        filename: str,
        dataset_info: Dict[str, Any],
        cleaning_info: Dict[str, Any],
        interpolation_info: Dict[str, Any],
        properties: Dict[str, Any],
        original_data: Dict[str, List[float]],
        interpolated_data: Optional[Dict[str, List[float]]] = None,
        offset_line: Optional[Dict[str, List[float]]] = None,
        linear_fit: Optional[Dict[str, List[float]]] = None
    ) -> bytes:
        """
        Generate a complete PDF report
        
        Returns PDF bytes
        """
        buffer = io.BytesIO()
        doc = SimpleDocTemplate(
            buffer,
            pagesize=A4,
            rightMargin=20*mm,
            leftMargin=20*mm,
            topMargin=20*mm,
            bottomMargin=20*mm
        )
        
        styles = getSampleStyleSheet()
        
        # Custom styles
        title_style = ParagraphStyle(
            'CustomTitle',
            parent=styles['Heading1'],
            fontSize=24,
            spaceAfter=30,
            alignment=TA_CENTER,
            textColor=colors.HexColor('#1F2937')
        )
        
        heading_style = ParagraphStyle(
            'CustomHeading',
            parent=styles['Heading2'],
            fontSize=14,
            spaceBefore=20,
            spaceAfter=10,
            textColor=colors.HexColor('#374151')
        )
        
        normal_style = ParagraphStyle(
            'CustomNormal',
            parent=styles['Normal'],
            fontSize=10,
            spaceAfter=6
        )
        
        # Build content
        story = []
        
        # Title
        story.append(Paragraph("StrainLab Analysis Report", title_style))
        story.append(Paragraph(
            f"Generated: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}",
            ParagraphStyle('Date', parent=normal_style, alignment=TA_CENTER)
        ))
        story.append(Spacer(1, 20))
        story.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor('#E5E7EB')))
        story.append(Spacer(1, 20))
        
        # Dataset Information
        story.append(Paragraph("1. Dataset Information", heading_style))
        
        dataset_table_data = [
            ['Property', 'Value'],
            ['Filename', filename],
            ['Original Rows', str(dataset_info.get('original_rows', 'N/A'))],
            ['Cleaned Rows', str(dataset_info.get('cleaned_rows', 'N/A'))],
            ['Strain Column', str(dataset_info.get('strain_column', 'N/A'))],
            ['Stress Column', str(dataset_info.get('stress_column', 'N/A'))],
            ['Strain Unit', str(dataset_info.get('strain_unit', 'mm/mm'))],
            ['Stress Unit', str(dataset_info.get('stress_unit', 'MPa'))],
        ]
        
        dataset_table = Table(dataset_table_data, colWidths=[150, 300])
        dataset_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#3B82F6')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
            ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, 0), 10),
            ('BOTTOMPADDING', (0, 0), (-1, 0), 8),
            ('TOPPADDING', (0, 0), (-1, 0), 8),
            ('BACKGROUND', (0, 1), (-1, -1), colors.HexColor('#F9FAFB')),
            ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#D1D5DB')),
            ('FONTSIZE', (0, 1), (-1, -1), 9),
            ('TOPPADDING', (0, 1), (-1, -1), 6),
            ('BOTTOMPADDING', (0, 1), (-1, -1), 6),
        ]))
        story.append(dataset_table)
        story.append(Spacer(1, 20))
        
        # Preprocessing Information
        story.append(Paragraph("2. Preprocessing Settings", heading_style))
        
        cleaning_table_data = [
            ['Setting', 'Value'],
            ['Drop NaN Values', 'Yes' if cleaning_info.get('drop_nans', True) else 'No'],
            ['Remove Duplicates', 'Yes' if cleaning_info.get('remove_duplicates', True) else 'No'],
            ['Smoothing Method', str(cleaning_info.get('smoothing_method', 'None'))],
            ['Strain Range', f"{cleaning_info.get('strain_min', 'N/A')} - {cleaning_info.get('strain_max', 'N/A')}"],
        ]
        
        cleaning_table = Table(cleaning_table_data, colWidths=[150, 300])
        cleaning_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#10B981')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
            ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, 0), 10),
            ('BOTTOMPADDING', (0, 0), (-1, 0), 8),
            ('TOPPADDING', (0, 0), (-1, 0), 8),
            ('BACKGROUND', (0, 1), (-1, -1), colors.HexColor('#F9FAFB')),
            ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#D1D5DB')),
            ('FONTSIZE', (0, 1), (-1, -1), 9),
            ('TOPPADDING', (0, 1), (-1, -1), 6),
            ('BOTTOMPADDING', (0, 1), (-1, -1), 6),
        ]))
        story.append(cleaning_table)
        story.append(Spacer(1, 20))
        
        # Interpolation Information
        story.append(Paragraph("3. Interpolation Method", heading_style))
        
        interp_table_data = [
            ['Parameter', 'Value'],
            ['Method', str(interpolation_info.get('method', 'N/A'))],
            ['Resolution', str(interpolation_info.get('resolution', 'N/A'))],
        ]
        
        # Add method-specific params
        if interpolation_info.get('degree'):
            interp_table_data.append(['Polynomial Degree', str(interpolation_info['degree'])])
        if interpolation_info.get('boundary'):
            interp_table_data.append(['Boundary Condition', str(interpolation_info['boundary'])])
        
        interp_table = Table(interp_table_data, colWidths=[150, 300])
        interp_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#8B5CF6')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
            ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, 0), 10),
            ('BOTTOMPADDING', (0, 0), (-1, 0), 8),
            ('TOPPADDING', (0, 0), (-1, 0), 8),
            ('BACKGROUND', (0, 1), (-1, -1), colors.HexColor('#F9FAFB')),
            ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#D1D5DB')),
            ('FONTSIZE', (0, 1), (-1, -1), 9),
            ('TOPPADDING', (0, 1), (-1, -1), 6),
            ('BOTTOMPADDING', (0, 1), (-1, -1), 6),
        ]))
        story.append(interp_table)
        story.append(Spacer(1, 20))
        
        # Generate and add plot
        story.append(Paragraph("4. Stress-Strain Curve", heading_style))
        
        try:
            # Create plot
            yield_point = None
            if properties.get('yield_strain') and properties.get('yield_strength'):
                yield_point = (properties['yield_strain'], properties['yield_strength'])
            
            plot_bytes = cls.create_stress_strain_plot(
                original_strain=original_data.get('strain', []),
                original_stress=original_data.get('stress', []),
                interpolated_strain=interpolated_data.get('strain') if interpolated_data else None,
                interpolated_stress=interpolated_data.get('stress') if interpolated_data else None,
                yield_point=yield_point,
                offset_line=offset_line,
                linear_fit=linear_fit
            )
            
            # Add image
            img = Image(io.BytesIO(plot_bytes), width=450, height=320)
            story.append(img)
        except Exception as e:
            story.append(Paragraph(f"[Chart generation failed: {str(e)}]", normal_style))
        
        story.append(Spacer(1, 20))
        
        # Mechanical Properties
        story.append(Paragraph("5. Mechanical Properties", heading_style))
        
        props_table_data = [
            ['Property', 'Value', 'Unit'],
            ["Young's Modulus (E)", f"{properties.get('youngs_modulus', 0):.2f}", properties.get('youngs_modulus_unit', 'MPa')],
            ["E Fit R²", f"{properties.get('youngs_modulus_r2', 0):.6f}", '-'],
            ['Linear Region', f"{properties.get('linear_region_start', 0):.4f} - {properties.get('linear_region_end', 0):.4f}", 'mm/mm'],
        ]
        
        if properties.get('yield_strength') is not None:
            props_table_data.append(['0.2% Yield Strength', f"{properties['yield_strength']:.2f}", 'MPa'])
            props_table_data.append(['Yield Strain', f"{properties.get('yield_strain', 0):.4f}", 'mm/mm'])
        
        props_table_data.extend([
            ['Ultimate Tensile Strength', f"{properties.get('ultimate_tensile_strength', 0):.2f}", 'MPa'],
            ['UTS Strain', f"{properties.get('uts_strain', 0):.4f}", 'mm/mm'],
            ['Fracture Strain', f"{properties.get('fracture_strain', 0):.4f}", 'mm/mm'],
        ])
        
        if properties.get('toughness') is not None:
            props_table_data.append(['Toughness', f"{properties['toughness']:.4f}", properties.get('toughness_unit', 'MJ/m³')])
        
        props_table = Table(props_table_data, colWidths=[180, 150, 100])
        props_table.setStyle(TableStyle([
            ('BACKGROUND', (0, 0), (-1, 0), colors.HexColor('#EF4444')),
            ('TEXTCOLOR', (0, 0), (-1, 0), colors.white),
            ('ALIGN', (0, 0), (0, -1), 'LEFT'),
            ('ALIGN', (1, 0), (-1, -1), 'CENTER'),
            ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
            ('FONTSIZE', (0, 0), (-1, 0), 10),
            ('BOTTOMPADDING', (0, 0), (-1, 0), 8),
            ('TOPPADDING', (0, 0), (-1, 0), 8),
            ('BACKGROUND', (0, 1), (-1, -1), colors.HexColor('#F9FAFB')),
            ('GRID', (0, 0), (-1, -1), 0.5, colors.HexColor('#D1D5DB')),
            ('FONTSIZE', (0, 1), (-1, -1), 9),
            ('TOPPADDING', (0, 1), (-1, -1), 6),
            ('BOTTOMPADDING', (0, 1), (-1, -1), 6),
        ]))
        story.append(props_table)
        
        # Footer
        story.append(Spacer(1, 40))
        story.append(HRFlowable(width="100%", thickness=1, color=colors.HexColor('#E5E7EB')))
        story.append(Paragraph(
            "Generated by StrainLab - Stress-Strain Curve Analysis Tool",
            ParagraphStyle('Footer', parent=normal_style, alignment=TA_CENTER, textColor=colors.gray)
        ))
        
        # Build PDF
        doc.build(story)
        buffer.seek(0)
        return buffer.getvalue()
