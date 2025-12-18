import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

/**
 * Interface représentant un véhicule du parc automobile
 * Correspond au modèle Vehicule du schema.json
 */
export interface Vehicule {
  id?: number;                        // Identifiant unique (généré par le backend)
  immatriculation: string;            // Numéro d'immatriculation (unique, max 121 caractères)
  kilometrage_actuel: number;         // Kilométrage actuel du véhicule (>= 0)
  mise_en_circulation: string;        // Date de mise en circulation (DateField)
  carburant: 'ESS' | 'DIE' | 'HYB';  // Type de carburant: ESS (Essence), DIE (Diesel), HYB (Hybride)
  modele: number;                     // ID du modèle (ForeignKey vers Modele, PROTECT)
  estDisponibilite: boolean;          // Disponibilité du véhicule
  date_visite?: string;               // Date de la dernière visite technique (nullable)
  date_vidange?: string;              // Date de la dernière vidange (nullable)
  date_creation?: string;             // Date de création (gérée par le backend)
  date_modification?: string;         // Date de dernière modification (gérée par le backend)
  cree_par?: number;                  // ID de l'utilisateur créateur
  modifie_par?: number;               // ID de l'utilisateur modificateur
  modele_info?: {                     // Informations du modèle (en lecture seule)
    id: number;
    designation: string;
    marque: string;
    type_vehicule: string;
  };
}

/**
 * Interface représentant la réponse paginée de l'API Django
 * Django REST Framework retourne toujours les listes dans ce format
 */
interface PaginatedResponse<T> {
  count: number;              // Nombre total d'enregistrements
  next: string | null;        // URL de la page suivante (null si dernière page)
  previous: string | null;    // URL de la page précédente (null si première page)
  results: T[];               // Tableau des résultats de la page actuelle
}

/**
 * Service pour gérer les opérations CRUD sur les véhicules
 * Communique avec l'API Django REST Framework
 */
@Injectable({
  providedIn: 'root'
})
export class VehiculeService {
  /** URL de base de l'API Django pour les véhicules */
  private apiUrl = 'http://localhost:8000/api/vehicules';

  constructor(private http: HttpClient) {}

  /**
   * Récupère tous les véhicules depuis l'API
   * @returns Observable contenant un tableau de véhicules
   */
  getAll(): Observable<Vehicule[]> {
    return this.http.get<PaginatedResponse<Vehicule>>(this.apiUrl + '/')
      .pipe(map(response => response.results));  // Extraction uniquement du tableau results
  }

  /**
   * Récupère un véhicule spécifique par son ID
   * @param id Identifiant du véhicule
   * @returns Observable contenant le véhicule
   */
  getById(id: number): Observable<Vehicule> {
    return this.http.get<Vehicule>(`${this.apiUrl}/${id}/`);
  }

  /**
   * Crée un nouveau véhicule dans la base de données
   * @param vehicule Données du véhicule à créer
   * @returns Observable contenant le véhicule créé (avec son ID généré)
   */
  create(vehicule: Vehicule): Observable<Vehicule> {
    return this.http.post<Vehicule>(this.apiUrl + '/', vehicule);
  }

  /**
   * Met à jour un véhicule existant
   * @param id Identifiant du véhicule à modifier
   * @param vehicule Nouvelles données du véhicule
   * @returns Observable contenant le véhicule mis à jour
   */
  update(id: number, vehicule: Vehicule): Observable<Vehicule> {
    return this.http.put<Vehicule>(`${this.apiUrl}/${id}/`, vehicule);
  }

  /**
   * Supprime un véhicule de la base de données
   * Note: La suppression peut échouer si le véhicule est utilisé par des missions, vidanges, etc.
   * @param id Identifiant du véhicule à supprimer
   * @returns Observable vide (void)
   */
  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}/`);
  }

  /**
   * Récupère les véhicules disponibles
   * @returns Observable contenant un tableau de véhicules disponibles
   */
  getDisponibles(): Observable<Vehicule[]> {
    return this.http.get<PaginatedResponse<Vehicule>>(`${this.apiUrl}/?estDisponibilite=true`)
      .pipe(map(response => response.results));
  }

  /**
   * Récupère les véhicules non disponibles
   * @returns Observable contenant un tableau de véhicules non disponibles
   */
  getIndisponibles(): Observable<Vehicule[]> {
    return this.http.get<PaginatedResponse<Vehicule>>(`${this.apiUrl}/?estDisponibilite=false`)
      .pipe(map(response => response.results));
  }
}
