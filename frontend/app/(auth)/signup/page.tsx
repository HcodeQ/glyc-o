import { signupMedecin } from "../actions"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card } from "@/components/ui/card"
import Link from "next/link"

export default async function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>
}) {
  const params = await searchParams

  return (
    <div className="flex min-h-[80vh] items-center justify-center">
      <Card className="w-full max-w-md p-6">
        <h1 className="text-2xl font-bold">Inscription médecin</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Votre identité sera vérifiée par un administrateur avant activation.
        </p>

        {params.error && (
          <p className="mt-4 rounded-md bg-destructive/10 p-3 text-sm text-destructive">
            {params.error}
          </p>
        )}

        <form action={signupMedecin} className="mt-6 space-y-4" encType="multipart/form-data">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="prenom">Prénom</Label>
              <Input id="prenom" name="prenom" required />
            </div>
            <div className="space-y-1">
              <Label htmlFor="nom">Nom</Label>
              <Input id="nom" name="nom" required />
            </div>
          </div>
          <div className="space-y-1">
            <Label htmlFor="specialite">Spécialité</Label>
            <Input id="specialite" name="specialite" placeholder="Diabétologie, médecine générale…" />
          </div>
          <div className="space-y-1">
            <Label htmlFor="telephone">Téléphone</Label>
            <Input id="telephone" name="telephone" placeholder="+228…" />
          </div>
          <div className="space-y-1">
            <Label htmlFor="email">Email</Label>
            <Input id="email" name="email" type="email" required />
          </div>
          <div className="space-y-1">
            <Label htmlFor="password">Mot de passe</Label>
            <Input id="password" name="password" type="password" required minLength={6} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="piece">Pièce d'identité</Label>
            <Input id="piece" name="piece" type="file" accept="image/*,application/pdf" required />
          </div>
          <Button type="submit" className="w-full">
            Créer mon compte
          </Button>
        </form>

        <p className="mt-4 text-center text-sm text-muted-foreground">
          Déjà inscrit ?{" "}
          <Link href="/login" className="text-primary hover:underline">
            Se connecter
          </Link>
        </p>
      </Card>
    </div>
  )
}
