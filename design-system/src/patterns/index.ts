/**
 * Real-estate domain pattern library (REA-8) — composed blocks built only from
 * REA-6/7 primitives + foundation tokens. Public surface for the gallery and
 * any consumer assembling deal/finance/party UIs.
 */
export * from './mock-data';
export * from './format';
export { MoneyFigure, type MoneyFigureProps } from './MoneyFigure';
export { StatusPill, type StatusPillProps } from './StatusPill';
export { PersonaChip, type PersonaChipProps } from './PersonaChip';
export { PartyAvatar, type PartyAvatarProps } from './PartyAvatar';
export { MetricTile, type MetricTileProps } from './MetricTile';
export { DealSummaryCard, type DealSummaryCardProps } from './DealSummaryCard';
export { DocumentRow, type DocumentRowProps } from './DocumentRow';
export {
  DealStageTimeline,
  type DealStageTimelineProps,
} from './DealStageTimeline';
export { DealsDataTable, type DealsDataTableProps } from './DealsDataTable';
export { EmptyState, type EmptyStateProps } from './EmptyState';
export {
  PageHeader,
  type PageHeaderProps,
  type BreadcrumbCrumb,
} from './PageHeader';
export {
  MediaGrid,
  MediaGridItem,
  type MediaPhoto,
  type MediaGridProps,
  type MediaGridItemProps,
} from './MediaGrid';
