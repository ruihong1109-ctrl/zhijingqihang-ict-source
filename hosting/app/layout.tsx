import type { Metadata } from "next";
export const metadata: Metadata = {
  title: "职场前传 · AI 职前教育与岗位实训",
  description: "探索职业、学习知识，在连续项目中练习岗位能力，积累可解释的实训成果。"
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="zh-CN"><body>{children}</body></html>;
}
