export interface Schema {
  /** The application to set up. */
  project?: string;
  /** Hex colour or preset name. */
  brand?: string;
  /** Colour mode used until the visitor picks one. */
  mode?: 'system' | 'light' | 'dark';
  /** Set up the translation layer. */
  i18n?: boolean;
  /** Install and use the Inter font. */
  font?: boolean;
  /** Install the optional icon pack package (tesserang-icons) and register it. */
  icons?: boolean;
}
