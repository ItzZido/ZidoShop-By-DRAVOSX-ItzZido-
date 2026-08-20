import { ToolType } from '../types';

export interface ToolDefinition {
  id: ToolType;
  name: string;
  nameAr: string;
  shortcut: string;
  iconName: string;
  cursor: string;
  group: 'selection' | 'painting' | 'transform' | 'text' | 'navigation' | 'utility';
  description: string;
  subTools?: ToolType[];
}

export class ToolRegistry {
  private static instance: ToolRegistry;
  private tools: Map<ToolType, ToolDefinition> = new Map();

  private constructor() {
    this.registerDefaultTools();
  }

  public static getInstance(): ToolRegistry {
    if (!ToolRegistry.instance) {
      ToolRegistry.instance = new ToolRegistry();
    }
    return ToolRegistry.instance;
  }

  public register(tool: ToolDefinition): void {
    this.tools.set(tool.id, tool);
  }

  public getTool(id: ToolType): ToolDefinition | undefined {
    return this.tools.get(id);
  }

  public getAllTools(): ToolDefinition[] {
    return Array.from(this.tools.values());
  }

  public getToolsByGroup(group: ToolDefinition['group']): ToolDefinition[] {
    return Array.from(this.tools.values()).filter((t) => t.group === group);
  }

  private registerDefaultTools(): void {
    // 1. Selection & Move Tools
    this.register({
      id: 'select',
      name: 'Move & Select Tool',
      nameAr: 'أداة التحريك والتحديد',
      shortcut: 'V',
      iconName: 'Move',
      cursor: 'move',
      group: 'selection',
      description: 'Move layers, selections, and guide lines (V)',
    });

    this.register({
      id: 'marquee-rect',
      name: 'Rectangular Marquee Tool',
      nameAr: 'تحديد مستطيل',
      shortcut: 'M',
      iconName: 'Square',
      cursor: 'crosshair',
      group: 'selection',
      description: 'Make a rectangular selection (M)',
    });

    this.register({
      id: 'marquee-ellipse',
      name: 'Elliptical Marquee Tool',
      nameAr: 'تحديد بيضاوي',
      shortcut: 'Shift+M',
      iconName: 'Circle',
      cursor: 'crosshair',
      group: 'selection',
      description: 'Make an elliptical selection (Shift+M)',
    });

    this.register({
      id: 'lasso',
      name: 'Lasso Tool',
      nameAr: 'حبل التحديد الحر',
      shortcut: 'L',
      iconName: 'Lasso',
      cursor: 'crosshair',
      group: 'selection',
      description: 'Make freehand selections (L)',
    });

    this.register({
      id: 'polygonal-lasso',
      name: 'Polygonal Lasso Tool',
      nameAr: 'حبل التحديد المضلع',
      shortcut: 'Shift+L',
      iconName: 'Hexagon',
      cursor: 'crosshair',
      group: 'selection',
      description: 'Make straight-edge polygon selections (Shift+L)',
    });

    this.register({
      id: 'magic-wand',
      name: 'Magic Wand Tool',
      nameAr: 'العصا السحرية',
      shortcut: 'W',
      iconName: 'Wand2',
      cursor: 'crosshair',
      group: 'selection',
      description: 'Select areas of similar color by tolerance (W)',
    });

    this.register({
      id: 'quick-select',
      name: 'Quick Selection Tool',
      nameAr: 'التحديد السريع',
      shortcut: 'Shift+W',
      iconName: 'Sparkles',
      cursor: 'crosshair',
      group: 'selection',
      description: 'Paint quickly to find and expand selection edges (Shift+W)',
    });

    // 2. Painting & Drawing Tools (Phase 2 Full Suite)
    this.register({
      id: 'brush',
      name: 'Brush Tool',
      nameAr: 'أداة الفرشاة',
      shortcut: 'B',
      iconName: 'Paintbrush',
      cursor: 'crosshair',
      group: 'painting',
      description: 'Paints smooth brush strokes with dynamics, scatter, and textures (B)',
      subTools: ['brush', 'pencil', 'color-replace', 'mixer-brush'],
    });

    this.register({
      id: 'pencil',
      name: 'Pencil Tool',
      nameAr: 'أداة القلم',
      shortcut: 'Shift+B',
      iconName: 'Pencil',
      cursor: 'crosshair',
      group: 'painting',
      description: 'Draw hard-edged 1-bit crisp lines (Shift+B)',
      subTools: ['brush', 'pencil', 'color-replace', 'mixer-brush'],
    });

    this.register({
      id: 'color-replace',
      name: 'Color Replacement Tool',
      nameAr: 'أداة استبدال الألوان',
      shortcut: 'Alt+B',
      iconName: 'Sparkle',
      cursor: 'crosshair',
      group: 'painting',
      description: 'Replaces specific colors while retaining luminance and texture (Alt+B)',
      subTools: ['brush', 'pencil', 'color-replace', 'mixer-brush'],
    });

    this.register({
      id: 'mixer-brush',
      name: 'Mixer Brush Tool',
      nameAr: 'فرشاة الخلط والمزج الزيتي',
      shortcut: 'Ctrl+B',
      iconName: 'Palette',
      cursor: 'crosshair',
      group: 'painting',
      description: 'Simulates realistic painting techniques like blending canvas colors and wet paint (Ctrl+B)',
      subTools: ['brush', 'pencil', 'color-replace', 'mixer-brush'],
    });

    this.register({
      id: 'eraser',
      name: 'Eraser Tool',
      nameAr: 'أداة الممحاة',
      shortcut: 'E',
      iconName: 'Eraser',
      cursor: 'crosshair',
      group: 'painting',
      description: 'Erases pixels to transparency with customizable brush dynamics (E)',
      subTools: ['eraser', 'background-eraser', 'magic-eraser'],
    });

    this.register({
      id: 'background-eraser',
      name: 'Background Eraser Tool',
      nameAr: 'ممحاة الخلفية التلقائية',
      shortcut: 'Shift+E',
      iconName: 'Scissors',
      cursor: 'crosshair',
      group: 'painting',
      description: 'Erases matching background colors while maintaining foreground borders (Shift+E)',
      subTools: ['eraser', 'background-eraser', 'magic-eraser'],
    });

    this.register({
      id: 'magic-eraser',
      name: 'Magic Eraser Tool',
      nameAr: 'الممحاة السحرية',
      shortcut: 'Alt+E',
      iconName: 'Wand2',
      cursor: 'crosshair',
      group: 'painting',
      description: 'Erases all contiguous areas of similar color with a single click (Alt+E)',
      subTools: ['eraser', 'background-eraser', 'magic-eraser'],
    });

    this.register({
      id: 'pattern-stamp',
      name: 'Pattern Stamp Tool',
      nameAr: 'أداة ختم النقوش والأنماط',
      shortcut: 'S',
      iconName: 'Stamp',
      cursor: 'crosshair',
      group: 'painting',
      description: 'Paints repeating patterns or procedural textures using brush tips (S)',
    });

    this.register({
      id: 'history-brush',
      name: 'History Brush Tool',
      nameAr: 'فرشاة المحفوظات التاريخية',
      shortcut: 'Y',
      iconName: 'History',
      cursor: 'crosshair',
      group: 'painting',
      description: 'Paints from a selected history state snapshot onto the current layer (Y)',
      subTools: ['history-brush', 'art-history-brush'],
    });

    this.register({
      id: 'art-history-brush',
      name: 'Art History Brush',
      nameAr: 'فرشاة المحفوظات الفنية',
      shortcut: 'Shift+Y',
      iconName: 'Brush',
      cursor: 'crosshair',
      group: 'painting',
      description: 'Paints stylized artistic swirls, dabs, and curls from history state (Shift+Y)',
      subTools: ['history-brush', 'art-history-brush'],
    });

    this.register({
      id: 'bucket',
      name: 'Paint Bucket Tool',
      nameAr: 'دلو الطلاء',
      shortcut: 'G',
      iconName: 'PaintBucket',
      cursor: 'crosshair',
      group: 'painting',
      description: 'Fills similar colored areas with foreground color or pattern (G)',
      subTools: ['bucket', 'gradient'],
    });

    this.register({
      id: 'gradient',
      name: 'Gradient Tool',
      nameAr: 'أداة التدرج اللوني',
      shortcut: 'Shift+G',
      iconName: 'Blend',
      cursor: 'crosshair',
      group: 'painting',
      description: 'Creates linear, radial, angle, reflected, or diamond gradients (Shift+G)',
      subTools: ['bucket', 'gradient'],
    });

    // 3. Text & Typography
    this.register({
      id: 'text',
      name: 'Horizontal Type Tool',
      nameAr: 'أداة كتابة النص',
      shortcut: 'T',
      iconName: 'Type',
      cursor: 'text',
      group: 'text',
      description: 'Creates and edits type layers with custom fonts (T)',
    });

    // 4. Transform & Crop
    this.register({
      id: 'transform',
      name: 'Free Transform',
      nameAr: 'التحويل الحر',
      shortcut: 'Ctrl+T',
      iconName: 'Crop',
      cursor: 'default',
      group: 'transform',
      description: 'Scale, rotate, and skew active layer or selection (Ctrl+T)',
    });

    this.register({
      id: 'eyedropper',
      name: 'Eyedropper Tool',
      nameAr: 'القطارة لأخذ اللون',
      shortcut: 'I',
      iconName: 'Pipette',
      cursor: 'crosshair',
      group: 'utility',
      description: 'Samples colors from any point on the image (I)',
    });

    this.register({
      id: 'hand',
      name: 'Hand Tool',
      nameAr: 'أداة اليد لتحريك العرض',
      shortcut: 'H',
      iconName: 'Hand',
      cursor: 'grab',
      group: 'navigation',
      description: 'Pan across the image canvas (H / Spacebar)',
    });

    this.register({
      id: 'zoom',
      name: 'Zoom Tool',
      nameAr: 'أداة العدسة والتكبير',
      shortcut: 'Z',
      iconName: 'ZoomIn',
      cursor: 'zoom-in',
      group: 'navigation',
      description: 'Magnifies or reduces the view of an image (Z)',
    });
  }
}

export const toolRegistry = ToolRegistry.getInstance();
