import Image from "next/image"
import { cn } from "@/lib/utils"

interface ExerciseIllustrationProps {
  exerciseName: string
  imageUrl: string
  className?: string
}

export function ExerciseIllustration({ exerciseName, imageUrl, className }: ExerciseIllustrationProps) {
  return (
    <div className={cn("relative rounded-md overflow-hidden bg-muted", className)}>
      <div className="aspect-video relative">
        <Image
          src={imageUrl || "/placeholder.svg"}
          alt={`Illustration de l'exercice: ${exerciseName}`}
          fill
          className="object-cover"
          sizes="(max-width: 768px) 100vw, 400px"
        />
      </div>
    </div>
  )
}
