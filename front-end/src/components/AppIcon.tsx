import {
  Archive,
  ArrowLeft,
  CaretRight,
  Check,
  CircleHalf,
  Gear,
  House,
  MagnifyingGlass,
  MapPin,
  Moon,
  PencilSimple,
  Plus,
  Sun,
  Tag,
  Trash,
  WarningCircle,
  X,
  type IconWeight,
} from 'phosphor-react-native';

const icons = {
  archive: Archive,
  back: ArrowLeft,
  caret: CaretRight,
  check: Check,
  clear: X,
  gear: Gear,
  home: House,
  location: MapPin,
  moon: Moon,
  pencil: PencilSimple,
  plus: Plus,
  search: MagnifyingGlass,
  sun: Sun,
  system: CircleHalf,
  tag: Tag,
  trash: Trash,
  warning: WarningCircle,
} as const;

export type AppIconName = keyof typeof icons;
export const iconSize = { sm: 18, md: 22, lg: 28 } as const;

type AppIconProps = {
  name: AppIconName;
  color: string;
  size?: number;
  weight?: IconWeight;
};

export function AppIcon({ name, color, size = iconSize.md, weight = 'regular' }: AppIconProps) {
  const Icon = icons[name];
  return <Icon color={color} size={size} weight={weight} />;
}
