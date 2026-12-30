export const fontSizes = ["small", "medium", "large", "extra-large"] as const
export type FontSize = typeof fontSizes[number]

const labels: Record<FontSize, string> = {
  small: "Small", medium: "Medium", large: "Large", "extra-large": "Extra large",
}

export function FontSizeControl({ value, onChange }: { value: FontSize; onChange?: (size: FontSize) => void }) {
  return (
    <label className="font-size-control"><span>Font size</span>
      <select value={value} onChange={(event) => onChange?.(event.target.value as FontSize)}>
        {fontSizes.map((size) => <option key={size} value={size}>{labels[size]}</option>)}
      </select>
    </label>
  )
}
