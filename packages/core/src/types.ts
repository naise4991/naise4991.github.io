export interface IconDefinition {
  id: string;
  name: string;
  category: string;
  style: "outline";
  viewBox: string;
  body: string;
}

export interface IconMetadataRecord {
  id: string;
  name: string;
  category: string;
  tags: string[];
  style: "outline";
  file: string;
  viewBox: string;
  aliases: string[];
}

export interface CategoryRecord {
  id: string;
  name: string;
  count: number;
}

export interface IconRenderOptions {
  size?: number | string;
  color?: string;
  strokeWidth?: number | string;
  className?: string;
  title?: string;
  ariaLabel?: string;
}
