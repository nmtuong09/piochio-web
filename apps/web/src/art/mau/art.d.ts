/** Kiểu cho tranh SVG lấy nguyên từ bản mẫu. Chuỗi trả về là SVG tĩnh của mình, không chứa dữ liệu người dùng. */
export declare const V: Record<string, () => string>;
export declare const capArt: Record<string, string>;
export declare const I: Record<string, string>;
export declare const LOGO: string;
export declare function ic(name: string): string;
export declare function tranhSvg(key: string, alt?: string): string;
