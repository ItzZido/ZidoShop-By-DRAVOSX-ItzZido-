import { SelectionMask } from '../types';
import { createBlankCanvas } from '../utils/imageUtils';

export class SelectionEngine {
  private marchOffset = 0;
  private animFrameId: number | null = null;

  public drawMarchingAnts(
    ctx: CanvasRenderingContext2D,
    selection: SelectionMask,
    zoom = 1,
    panX = 0,
    panY = 0
  ): void {
    if (!selection.active) return;

    ctx.save();
    ctx.translate(panX, panY);
    ctx.scale(zoom, zoom);

    ctx.lineWidth = 1 / zoom;
    ctx.lineCap = 'butt';
    ctx.lineJoin = 'miter';

    this.marchOffset = (this.marchOffset + 0.25) % 8;

    // Draw white background stroke
    ctx.strokeStyle = '#ffffff';
    ctx.setLineDash([4 / zoom, 4 / zoom]);
    ctx.lineDashOffset = -this.marchOffset / zoom;
    this.strokePath(ctx, selection);

    // Draw black foreground stroke
    ctx.strokeStyle = '#000000';
    ctx.setLineDash([4 / zoom, 4 / zoom]);
    ctx.lineDashOffset = -(this.marchOffset + 4) / zoom;
    this.strokePath(ctx, selection);

    ctx.restore();
  }

  private strokePath(ctx: CanvasRenderingContext2D, selection: SelectionMask): void {
    ctx.beginPath();

    if (selection.type === 'rect' && selection.bounds) {
      ctx.rect(
        selection.bounds.x,
        selection.bounds.y,
        selection.bounds.width,
        selection.bounds.height
      );
    } else if (selection.type === 'ellipse' && selection.bounds) {
      ctx.ellipse(
        selection.bounds.x + selection.bounds.width / 2,
        selection.bounds.y + selection.bounds.height / 2,
        Math.abs(selection.bounds.width / 2),
        Math.abs(selection.bounds.height / 2),
        0,
        0,
        Math.PI * 2
      );
    } else if (
      (selection.type === 'freehand' || selection.type === 'polygon') &&
      selection.points &&
      selection.points.length > 1
    ) {
      ctx.moveTo(selection.points[0].x, selection.points[0].y);
      for (let i = 1; i < selection.points.length; i++) {
        ctx.lineTo(selection.points[i].x, selection.points[i].y);
      }
      ctx.closePath();
    } else if (selection.maskCanvas) {
      // For pixel-accurate magic wand / quick selection, outline bounding box
      if (selection.bounds) {
        ctx.rect(
          selection.bounds.x,
          selection.bounds.y,
          selection.bounds.width,
          selection.bounds.height
        );
      }
    }

    ctx.stroke();
  }

  public createMaskFromBounds(
    width: number,
    height: number,
    selection: SelectionMask
  ): HTMLCanvasElement {
    const mask = createBlankCanvas(width, height);
    const ctx = mask.getContext('2d');
    if (!ctx) return mask;

    ctx.fillStyle = '#ffffff';

    if (selection.type === 'rect' && selection.bounds) {
      ctx.fillRect(
        selection.bounds.x,
        selection.bounds.y,
        selection.bounds.width,
        selection.bounds.height
      );
    } else if (selection.type === 'ellipse' && selection.bounds) {
      ctx.beginPath();
      ctx.ellipse(
        selection.bounds.x + selection.bounds.width / 2,
        selection.bounds.y + selection.bounds.height / 2,
        Math.abs(selection.bounds.width / 2),
        Math.abs(selection.bounds.height / 2),
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
    } else if (selection.points && selection.points.length > 2) {
      ctx.beginPath();
      ctx.moveTo(selection.points[0].x, selection.points[0].y);
      for (let i = 1; i < selection.points.length; i++) {
        ctx.lineTo(selection.points[i].x, selection.points[i].y);
      }
      ctx.closePath();
      ctx.fill();
    }

    return mask;
  }
}

export const selectionEngine = new SelectionEngine();
