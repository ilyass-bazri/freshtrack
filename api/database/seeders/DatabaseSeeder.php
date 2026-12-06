<?php

namespace Database\Seeders;

use App\Models\Categorie;
use App\Models\Lot;
use App\Models\Perte;
use App\Models\User;
use Illuminate\Database\Seeder;

// No WithoutModelEvents: Lot needs its saving event to compute expire_le.
class DatabaseSeeder extends Seeder
{
    /** Generic demo catalogue: [unit, shelf life in hours]. */
    private const CATALOGUE = [
        'Viandes' => [
            'Poulet cuit' => ['kg', 72],
            'Steak haché' => ['kg', 24],
            'Jambon de dinde tranché' => ['kg', 96],
        ],
        'Légumes' => [
            'Tomates tranchées' => ['kg', 48],
            'Oignons émincés' => ['kg', 72],
            'Poivrons en lanières' => ['kg', 72],
            'Champignons tranchés' => ['kg', 48],
        ],
        'Produits laitiers' => [
            'Mozzarella râpée' => ['kg', 96],
            'Crème fraîche' => ['litre', 72],
        ],
        'Sauces' => [
            'Sauce tomate maison' => ['litre', 72],
            'Sauce blanche à l\'ail' => ['litre', 48],
        ],
        'Pâtes et boulangerie' => [
            'Pâte à pizza' => ['bac', 48],
            'Pains burger décongelés' => ['piece', 24],
        ],
        'Desserts' => [
            'Mousse au chocolat' => ['piece', 48],
            'Salade de fruits' => ['bac', 24],
        ],
    ];

    public function run(): void
    {
        // Demo-only accounts (password: "password"), documented in the README.
        $manager = User::factory()->manager()->create(['name' => 'Gérant Démo', 'email' => 'manager@freshtrack.test']);
        $employe = User::factory()->create(['name' => 'Employé Démo', 'email' => 'employe@freshtrack.test']);

        $i = 0;
        foreach (self::CATALOGUE as $categorieNom => $produits) {
            $categorie = Categorie::create(['nom' => $categorieNom]);

            foreach ($produits as $nom => [$unite, $heures]) {
                $produit = $categorie->produits()->create([
                    'nom' => $nom, 'unite' => $unite, 'duree_conservation_heures' => $heures,
                ]);
                $auteur = $i % 2 ? $employe : $manager;
                $lot = fn (float $heuresEcoulees, float $quantite, string $statut = 'actif') => Lot::create([
                    'produit_id' => $produit->id, 'user_id' => $auteur->id, 'quantite' => $quantite,
                    'prepare_le' => now()->subMinutes((int) ($heuresEcoulees * 60)), 'statut' => $statut,
                ]);

                $this->historique($produit, $i, $manager, $employe);

                $lot(2, 4 + $i % 3);                        // frais
                $lot($heures - 3, 2 + $i % 2);              // bientot: expires in ~3h
                $lot($heures + 30, 3, 'consomme');          // older batch, used up
                if ($i % 2 === 0) {
                    $expire = $lot($heures + 4, 2.5);       // expire: past its date
                }
                if ($i % 4 === 0) {                         // half of them already thrown away
                    Perte::create([
                        'lot_id' => $expire->id, 'user_id' => $manager->id,
                        'quantite' => 2.5, 'motif' => 'expire', 'note' => 'Date dépassée au contrôle du matin',
                    ]); // the full loss switches the batch to "jete"
                }
                $i++;
            }
        }

        // A few partial losses on fresh batches (remaining quantity stays > 0).
        $this->pertesPartielles($employe);
    }

    /**
     * Eight weeks of finished batches for the statistics page: one batch every other day per product,
     * mostly used up, some partly lost, some thrown away. Deterministic, so the figures are stable.
     * Every 4th product (i % 4 === 1) is over-prepared and wasted more often.
     */
    private function historique($produit, int $i, User $manager, User $employe): void
    {
        $motifs = ['erreur', 'contamine', 'autre'];

        for ($jour = 56; $jour >= 4; $jour -= 2) {
            $prepare = now()->subDays($jour)->setTime(9 + $i % 3, 0);
            $quantite = 3 + $i % 3 + ($i % 4 === 1 ? 2 : 0);
            $issue = ($i + $jour / 2) % ($i % 4 === 1 ? 3 : 8); // 0: thrown, 1: partly lost, else used up
            $auteur = $jour % 4 ? $employe : $manager;

            $lot = Lot::create([
                'produit_id' => $produit->id, 'user_id' => $auteur->id, 'quantite' => $quantite,
                'prepare_le' => $prepare, 'statut' => $issue === 0 ? 'actif' : 'consomme',
            ]);
            $lot->forceFill(['created_at' => $prepare, 'updated_at' => $prepare])->saveQuietly();

            if ($issue > 1) {
                continue;
            }
            $perte = Perte::create([ // a full loss switches the active batch to "jete"
                'lot_id' => $lot->id, 'user_id' => $auteur->id,
                'quantite' => $issue === 0 ? $quantite : ($i % 4 === 1 ? 1 : 0.5),
                'motif' => $issue === 0 ? 'expire' : $motifs[($i + $jour) % 3],
                'note' => $issue === 0 ? 'Date dépassée' : null,
            ]);
            $declare = $issue === 0 ? $lot->expire_le : $prepare->copy()->addHours(5);
            $perte->forceFill(['created_at' => $declare, 'updated_at' => $declare])->saveQuietly();
        }
    }

    private function pertesPartielles(User $employe): void
    {
        Lot::where('statut', 'actif')->orderBy('id')->take(3)->get()->each(fn (Lot $l) => Perte::create([
            'lot_id' => $l->id, 'user_id' => $employe->id, 'quantite' => 0.5,
            'motif' => 'erreur', 'note' => 'Tombé pendant le service',
        ]));
    }
}
