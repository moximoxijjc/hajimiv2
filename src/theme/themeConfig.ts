export const getThemeConfig = () => ({
  bg: "dark:bg-[#141210] bg-[#FAF9F7]",
  sidebar: "dark:bg-[#1A1918] bg-white/80 backdrop-blur-xl",
  text: "dark:text-[#F5F3F0] text-[#1A1815]",
  textSecondary: "dark:text-[#9A9590] text-[#6B6560]",
  border: "dark:border-[#2A2825] border-[#E8E5E0]",
  card: "dark:bg-[#1F1D1A] bg-white",
  hover: "dark:hover:bg-[#2A2825] hover:bg-[#F5F3F0]",
  input: "dark:bg-[#1A1918] dark:border-[#2A2825] bg-white border-[#E8E5E0]",
  button: "dark:bg-[#252320] bg-white",
  buttonPrimary: "dark:bg-[#D9782A] bg-[#D9782A] hover:opacity-90",
  preview: "dark:bg-[#1A1918] bg-white"
});

export type ThemeConfig = ReturnType<typeof getThemeConfig>;
