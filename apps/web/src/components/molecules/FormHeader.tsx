import { Heading } from '../atoms/Heading.tsx'
import { Text } from '../atoms/Text.tsx'

type FormHeaderProps = {
  title: string
  subtitle: string
}

export function FormHeader({ title, subtitle }: FormHeaderProps) {
  return (
    <div className="flex flex-col gap-6">
      <Heading>{title}</Heading>
      <Text className="text-2xl">{subtitle}</Text>
    </div>
  )
}
