export const LAB_PROFILES = [
  {
    key: "huggingface",
    name: "Hugging Face",
    handle: "huggingface.co/xninetzy-labs",
    url: "https://huggingface.co/xninetzy-labs",
  },
  {
    key: "kaggle",
    name: "Kaggle",
    handle: "kaggle.com/x90labs",
    url: "https://www.kaggle.com/x90labs",
  },
] as const

export type LabProfileKey = (typeof LAB_PROFILES)[number]["key"]
