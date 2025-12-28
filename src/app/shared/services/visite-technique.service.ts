import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

// ============================================================
//  INTERFACE POUR LA PAGINATION DJANGO REST FRAMEWORK
// ============================================================
/**
 * Interface pour la réponse paginée de Django REST Framework
 */
export interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

// ============================================================
//  INTERFACE VISITE TECHNIQUE (aligné avec schema.json)
// ============================================================
/**
 * Interface représentant une Visite Technique selon le schéma Django
 * 
 * Champs Django:
 * - id: BigAutoField (clé primaire)
 * - vehicule: ForeignKey vers Vehicule (CASCADE)
 * - conducteur: ForeignKey vers Conducteur (PROTECT)
 * - date_visite: DateField
 * - observation: TextField (blank=True)
 * - document: FileField (upload_to='visites_techniques/', null=True, blank=True)
 * - date_creation: DateTimeField (auto_now_add)
 * - date_modification: DateTimeField (auto_now)
 * - cree_par: ForeignKey vers Utilisateur
 * - modifie_par: ForeignKey vers Utilisateur
 */
export interface VisiteTechnique {
  id?: number;
  vehicule: number;                    // ID du véhicule (ForeignKey)
  vehicule_immatriculation?: string;   // Lecture seule - immatriculation du véhicule
  conducteur: number;                  // ID du conducteur (ForeignKey)
  date_visite: string;                 // Format: YYYY-MM-DD
  observation: string;                 // Observations lors de la visite
  document?: string;                   // URL du document PDF (optionnel)
  date_creation?: string;              // Auto-généré par le backend
  date_modification?: string;          // Auto-généré par le backend
  cree_par?: number;                   // ID de l'utilisateur créateur
  modifie_par?: number;                // ID de l'utilisateur modificateur
}

/**
 * Payload pour la création/modification d'une visite technique
 * (sans les champs auto-générés et read-only)
 */
export interface VisiteTechniquePayload {
  vehicule: number;
  conducteur: number;
  date_visite: string;
  observation: string;
  document?: string | File;  // Peut être une URL ou un fichier à uploader
}

@Injectable({
  providedIn: 'root'
})
export class VisiteTechniqueService {

  /** 🔗 URL de base de l'API Django */
  private apiUrl = 'http://localhost:8000/api/visites-techniques';

  constructor(private http: HttpClient) {}

  // ============================================================
  //  OPÉRATIONS CRUD - CONNECTÉES À L'API DJANGO
  // ============================================================

  /**
   * 📄 RÉCUPÉRER TOUTES LES VISITES TECHNIQUES
   * @returns Observable<VisiteTechnique[]> Liste de toutes les visites
   */
  getVisitesTechniques(): Observable<VisiteTechnique[]> {
    return this.http.get<PaginatedResponse<VisiteTechnique>>(this.apiUrl + '/').pipe(
      map(response => response.results)
    );
  }

  /**
   * 🔍 RÉCUPÉRER UNE VISITE TECHNIQUE PAR ID
   * @param id ID de la visite technique
   * @returns Observable<VisiteTechnique> La visite correspondante
   */
  getVisiteTechniqueById(id: number): Observable<VisiteTechnique> {
    return this.http.get<VisiteTechnique>(`${this.apiUrl}/${id}/`);
  }

  /**
   * ✏️ CRÉER UNE NOUVELLE VISITE TECHNIQUE
   * @param visite Données de la visite à créer
   * @returns Observable<VisiteTechnique> La visite créée (avec son ID)
   */
  createVisiteTechnique(visite: VisiteTechniquePayload): Observable<VisiteTechnique> {
    // Si un fichier est présent, utiliser FormData pour l'upload
    if (visite.document && visite.document instanceof File) {
      const formData = new FormData();
      formData.append('vehicule', visite.vehicule.toString());
      formData.append('conducteur', visite.conducteur.toString());
      formData.append('date_visite', visite.date_visite);
      formData.append('observation', visite.observation);
      formData.append('document', visite.document);
      
      return this.http.post<VisiteTechnique>(this.apiUrl + '/', formData);
    }
    
    // Sinon, envoyer en JSON classique
    return this.http.post<VisiteTechnique>(this.apiUrl + '/', visite);
  }

  /**
   *  METTRE À JOUR UNE VISITE TECHNIQUE EXISTANTE
   * @param id ID de la visite à modifier
   * @param visite Nouvelles données
   * @returns Observable<VisiteTechnique> La visite mise à jour
   */
  updateVisiteTechnique(id: number, visite: Partial<VisiteTechniquePayload>): Observable<VisiteTechnique> {
    // Si un fichier est présent, utiliser FormData pour l'upload
    if (visite.document && visite.document instanceof File) {
      const formData = new FormData();
      if (visite.vehicule) formData.append('vehicule', visite.vehicule.toString());
      if (visite.conducteur) formData.append('conducteur', visite.conducteur.toString());
      if (visite.date_visite) formData.append('date_visite', visite.date_visite);
      if (visite.observation) formData.append('observation', visite.observation);
      formData.append('document', visite.document);
      
      return this.http.put<VisiteTechnique>(`${this.apiUrl}/${id}/`, formData);
    }
    
    // Sinon, envoyer en JSON classique
    return this.http.put<VisiteTechnique>(`${this.apiUrl}/${id}/`, visite);
  }

  /**
   *  SUPPRIMER UNE VISITE TECHNIQUE
   * @param id ID de la visite à supprimer
   * @returns Observable<void>
   */
  deleteVisiteTechnique(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}/`);
  }

  /**
   *  FILTRER LES VISITES PAR VÉHICULE
   * @param vehiculeId ID du véhicule
   * @returns Observable<VisiteTechnique[]> Visites du véhicule
   */
  getVisitesByVehicule(vehiculeId: number): Observable<VisiteTechnique[]> {
    return this.http.get<PaginatedResponse<VisiteTechnique>>(`${this.apiUrl}/?vehicule=${vehiculeId}`).pipe(
      map(response => response.results)
    );
  }

  /**
   *  FILTRER LES VISITES PAR CONDUCTEUR
   * @param conducteurId ID du conducteur
   * @returns Observable<VisiteTechnique[]> Visites du conducteur
   */
  getVisitesByConducteur(conducteurId: number): Observable<VisiteTechnique[]> {
    return this.http.get<PaginatedResponse<VisiteTechnique>>(`${this.apiUrl}/?conducteur=${conducteurId}`).pipe(
      map(response => response.results)
    );
  }
}
