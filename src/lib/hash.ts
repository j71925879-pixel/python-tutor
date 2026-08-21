/** 简单稳定的字符串哈希（djb2 变体），用于比较"代码是否与上次提交一致" */
export function hashCode(s: string): string {
  let h = 5381;
  for (let i = 0; i < s.length; i++) {
    h = ((h << 5) + h + s.charCodeAt(i)) | 0;
  }
  return (h >>> 0).toString(36);
}
