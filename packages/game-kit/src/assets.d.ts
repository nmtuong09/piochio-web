// Model và âm thanh nhúng vào file HTML dưới dạng data URL.
declare module "*.glb?inline" {
  const url: string;
  export default url;
}
declare module "*.mp3?inline" {
  const url: string;
  export default url;
}
