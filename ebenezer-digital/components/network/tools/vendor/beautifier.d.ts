type Opts = Record<string, unknown>;
declare const beautifier: {
  js: (src: string, opts?: Opts) => string;
  css: (src: string, opts?: Opts) => string;
  html: (src: string, opts?: Opts) => string;
};
export = beautifier;
