// Types for Zitoshop - Professional Raster Graphics Editor

export interface StrokePoint {
  x: number;
  y: number;
  pressure: number; // 0 to 1
  tiltX?: number;
  tiltY?: number;
  rotation?: number;
  time?: number;
  pointerType?: 'mouse' | 'pen' | 'touch';
}

export type ToolType =
  | 'select' // Move / Pick tool
  | 'marquee-rect'
  | 'marquee-ellipse'
  | 'lasso'
  | 'polygonal-lasso'
  | 'magic-wand'
  | 'quick-select'
  // Phase 2: Painting Tools
  | 'brush'
  | 'pencil'
  | 'color-replace'
  | 'mixer-brush'
  | 'eraser'
  | 'background-eraser'
  | 'magic-eraser'
  | 'bucket'
  | 'gradient'
  | 'pattern-stamp'
  | 'history-brush'
  | 'art-history-brush'
  // Other tools
  | 'text'
  | 'transform'
  | 'crop'
  | 'hand'
  | 'zoom'
  | 'eyedropper'
  | 'ruler-guide';

export type BlendMode =
  | 'normal'
  | 'dissolve'
  | 'behind'
  | 'clear'
  | 'darken'
  | 'multiply'
  | 'color-burn'
  | 'lighten'
  | 'screen'
  | 'color-dodge'
  | 'overlay'
  | 'soft-light'
  | 'hard-light'
  | 'difference'
  | 'exclusion'
  | 'hue'
  | 'saturation'
  | 'color'
  | 'luminosity';

export type BrushTipType =
  | 'round'
  | 'bristle'
  | 'calligraphy'
  | 'fan'
  | 'chalk'
  | 'splatter'
  | 'grass'
  | 'star'
  | 'charcoal'
  | 'pencil-2b'
  | 'watercolor-wash'
  | 'custom';

export interface BrushTipShape {
  tipType: BrushTipType;
  size: number;
  angle: number; // in degrees (0 to 360)
  roundness: number; // 1 to 100%
  hardness: number; // 0 to 100%
  spacing: number; // 1 to 500% (percentage of brush size)
  flipX: boolean;
  flipY: boolean;
}

export interface ShapeDynamics {
  enabled: boolean;
  sizeJitter: number; // 0 - 100%
  control: 'off' | 'pen-pressure' | 'fade';
  minDiameter: number; // 0 - 100%
  angleJitter: number; // 0 - 100%
  brushFollowDirection: boolean;
  roundnessJitter: number; // 0 - 100%
  minRoundness: number; // 1 - 100%
  flipXJitter: boolean;
  flipYJitter: boolean;
}

export interface ScatteringDynamics {
  enabled: boolean;
  scatter: number; // 0 - 1000%
  bothAxes: boolean;
  count: number; // 1 - 10
  countJitter: number; // 0 - 100%
}

export interface DualBrushSettings {
  enabled: boolean;
  mode: BlendMode;
  tipType: BrushTipType;
  size: number;
  spacing: number;
  scatter: number;
  count: number;
}

export interface ColorDynamics {
  enabled: boolean;
  foregroundBackgroundJitter: number; // 0 - 100%
  control: 'off' | 'pen-pressure';
  hueJitter: number; // 0 - 100%
  saturationJitter: number; // 0 - 100%
  brightnessJitter: number; // 0 - 100%
  purity: number; // -100 to 100%
  applyPerTip: boolean;
}

export interface TransferDynamics {
  enabled: boolean;
  opacityJitter: number; // 0 - 100%
  opacityControl: 'off' | 'pen-pressure' | 'fade';
  flowJitter: number; // 0 - 100%
  flowControl: 'off' | 'pen-pressure' | 'fade';
}

export interface BrushPose {
  overrideTiltX: number | null; // -90 to 90
  overrideTiltY: number | null; // -90 to 90
  overrideRotation: number | null; // 0 to 360
  overridePressure: number | null; // 0 to 1
}

export interface SymmetrySettings {
  mode: 'none' | 'vertical' | 'horizontal' | 'dual' | 'radial' | 'mandala';
  count: number; // 2, 4, 6, 8, 12
  centerX?: number;
  centerY?: number;
}

export interface MixerBrushSettings {
  wet: number; // 0 - 100%
  load: number; // 0 - 100%
  mix: number; // 0 - 100%
  flow: number; // 0 - 100%
  cleanBrushAfterStroke: boolean;
  loadColorAfterStroke: boolean;
  reservoirColor: string | null;
}

export interface ArtHistorySettings {
  style: 'tight-short' | 'tight-medium' | 'tight-long' | 'loose-medium' | 'loose-long' | 'dab' | 'curl';
  area: number; // radius in px
  tolerance: number; // 0 - 100
}

export interface PatternStampSettings {
  patternId: string; // 'dots' | 'grid' | 'carbon' | 'diagonal' | 'weave' | 'noise' | 'stars' | 'checker' | 'wood' | 'floral'
  scale: number; // 10 to 500%
  impressionist: boolean;
}

export type GradientStyle = 'linear' | 'radial' | 'angle' | 'reflected' | 'diamond';

export interface GradientSettings {
  type: GradientStyle;
  gradientStops: { color: string; offset: number }[];
  reverse: boolean;
  dither: boolean;
  transparency: boolean;
}

export interface BrushPreset {
  id: string;
  name: string;
  nameAr: string;
  category: 'General' | 'Dry Media' | 'Wet Media' | 'Ink & Calligraphy' | 'Special FX' | 'Custom';
  brushTip: BrushTipShape;
  shapeDynamics: ShapeDynamics;
  scattering: ScatteringDynamics;
  dualBrush: DualBrushSettings;
  colorDynamics: ColorDynamics;
  transfer: TransferDynamics;
  noise: boolean;
  wetEdges: boolean;
  airbrush: boolean;
  smoothing: boolean;
  smoothingFactor: number;
  blendMode: BlendMode;
  opacity: number;
  flow: number;
}

export interface Layer {
  id: string;
  name: string;
  type: 'raster' | 'text' | 'group';
  visible: boolean;
  locked: boolean;
  opacity: number; // 0 to 100
  blendMode: BlendMode;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number; // in degrees
  canvas?: HTMLCanvasElement; // For raster layers
  // Text specific properties
  text?: string;
  fontFamily?: string;
  fontSize?: number;
  fontWeight?: string;
  fontStyle?: 'normal' | 'italic';
  textAlign?: 'left' | 'center' | 'right';
  textColor?: string;
  lineHeight?: number;
  letterSpacing?: number;
  // Hierarchical group (for future/phase 1 support)
  childrenIds?: string[];
  parentId?: string | null;
}

export interface SelectionMask {
  active: boolean;
  type: 'rect' | 'ellipse' | 'polygon' | 'freehand' | 'custom-mask';
  bounds?: { x: number; y: number; width: number; height: number };
  points?: { x: number; y: number }[];
  // Pixel-level mask for magic wand / quick select / feathered selections
  maskCanvas?: HTMLCanvasElement;
  feather?: number;
}

export interface Guide {
  id: string;
  orientation: 'horizontal' | 'vertical';
  position: number; // in canvas pixel coordinates
}

export interface DocumentInfo {
  id: string;
  name: string;
  width: number;
  height: number;
  resolution: number; // DPI, default 72/300
  backgroundColor: string; // e.g. '#ffffff', '#000000', 'transparent'
  colorMode: 'RGB' | 'Grayscale';
}

export interface HistoryCommand {
  id: string;
  name: string;
  timestamp: number;
  icon?: string;
  // Snapshot data for fast rollback
  layersSnapshot: LayerSnapshot[];
  activeLayerId: string | null;
  selectionSnapshot?: SelectionMask;
}

export interface LayerSnapshot {
  id: string;
  name: string;
  type: 'raster' | 'text' | 'group';
  visible: boolean;
  locked: boolean;
  opacity: number;
  blendMode: BlendMode;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  imageData?: ImageData; // Pixel data copy
  dataUrl?: string; // Serialized base64 for export/save
  text?: string;
  fontFamily?: string;
  fontSize?: number;
  fontWeight?: string;
  fontStyle?: 'normal' | 'italic';
  textAlign?: 'left' | 'center' | 'right';
  textColor?: string;
  lineHeight?: number;
  letterSpacing?: number;
  childrenIds?: string[];
  parentId?: string | null;
}

export interface ToolSettings {
  // Brush & Tip settings
  brushSize: number;
  brushHardness: number; // 0 to 100
  brushOpacity: number; // 0 to 100
  brushFlow: number; // 0 to 100
  brushBlendMode: BlendMode;
  brushSmoothing: boolean;
  brushSmoothingFactor: number; // 0 to 100%
  airbrushMode: boolean;
  airbrushRate: number; // dabs per sec

  // Advanced Dynamics & Options
  brushTip: BrushTipShape;
  shapeDynamics: ShapeDynamics;
  scattering: ScatteringDynamics;
  dualBrush: DualBrushSettings;
  colorDynamics: ColorDynamics;
  transfer: TransferDynamics;
  brushPose: BrushPose;
  noise: boolean;
  wetEdges: boolean;
  pressureSizeEnabled: boolean;
  pressureOpacityEnabled: boolean;
  
  // Symmetry
  symmetry: SymmetrySettings;

  // Painting Specific Tools Settings
  mixerBrush: MixerBrushSettings;
  artHistory: ArtHistorySettings;
  patternStamp: PatternStampSettings;
  backgroundEraserLimits: 'contiguous' | 'discontiguous' | 'find-edges';
  backgroundEraserTolerance: number;
  magicEraserTolerance: number;
  magicEraserContiguous: boolean;
  magicEraserSampleAllLayers: boolean;
  
  // Selection
  selectionMode: 'new' | 'add' | 'subtract' | 'intersect';
  feather: number;
  tolerance: number; // For magic wand & bucket (0 - 255)
  contiguous: boolean; // For magic wand & bucket
  sampleAllLayers: boolean;
  
  // Gradient
  gradientType: GradientStyle;
  gradientStops: { color: string; offset: number }[];
  gradientReverse: boolean;
  gradientDither: boolean;
  
  // Colors
  foregroundColor: string;
  backgroundColor: string;
  
  // Text
  fontFamily: string;
  fontSize: number;
  fontWeight: string;
  textAlign: 'left' | 'center' | 'right';
  
  // Crop & Transform
  cropAspect: 'free' | '1:1' | '16:9' | '4:3' | '3:2';
}

export interface ViewportTransform {
  zoom: number; // 1 = 100%
  panX: number;
  panY: number;
}

export interface ZitoshopProjectFile {
  version: string;
  app: 'Zitoshop';
  createdAt: string;
  document: DocumentInfo;
  layers: LayerSnapshot[];
  guides: Guide[];
}
