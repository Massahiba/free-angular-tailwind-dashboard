import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

/**
 * Interface représentant un modèle de véhicule
 * Contient les informations de base d'un modèle (désignation, marque, type, etc.)
 */
export interface Modele {
  id?: number;                    // Identifiant unique (généré par le backend)
  designation: string;            // Nom du modèle (ex: Corolla, Sprinter)
  marque: 'TOYOTA' | 'MERCEDES' | 'HYUNDAI' | 'PEUGEOT' | 'RENAULT' | 'VOLVO';  // Marque du véhicule
  pays_origine: string;           // Pays de fabrication
  type_vehicule: 'BERLINE' | 'SUV' | 'PICKUP' | 'UTILITAIRE' | 'BUS' | 'MINIBUS';  // Type de véhicule
  date_creation?: string;         // Date de création (gérée par le backend)
  date_modification?: string;     // Date de dernière modification (gérée par le backend)
  cree_par?: number;             // ID de l'utilisateur créateur
  modifie_par?: number;          // ID de l'utilisateur modificateur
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
 * Service pour gérer les opérations CRUD sur les modèles de véhicules
 * Communique avec l'API Django REST Framework
 */
@Injectable({
  providedIn: 'root'
})
export class ModeleService {
  /** URL de base de l'API Django pour les modèles */
  private apiUrl = 'http://localhost:8000/api/modeles';

  constructor(private http: HttpClient) {}

  /**
   * Récupère tous les modèles depuis l'API
   * @returns Observable contenant un tableau de modèles
   */
  getAll(): Observable<Modele[]> {
    return this.http.get<PaginatedResponse<Modele>>(this.apiUrl + '/')
      .pipe(map(response => response.results));  // Extraction uniquement du tableau results
  }

  /**
   * Récupère un modèle spécifique par son ID
   * @param id Identifiant du modèle
   * @returns Observable contenant le modèle
   */
  getById(id: number): Observable<Modele> {
    return this.http.get<Modele>(`${this.apiUrl}/${id}/`);
  }

  /**
   * Crée un nouveau modèle dans la base de données
   * @param modele Données du modèle à créer
   * @returns Observable contenant le modèle créé (avec son ID généré)
   */
  create(modele: Modele): Observable<Modele> {
    return this.http.post<Modele>(this.apiUrl + '/', modele);
  }

  /**
   * Met à jour un modèle existant
   * @param id Identifiant du modèle à modifier
   * @param modele Nouvelles données du modèle
   * @returns Observable contenant le modèle mis à jour
   */
  update(id: number, modele: Modele): Observable<Modele> {
    return this.http.put<Modele>(`${this.apiUrl}/${id}/`, modele);
  }

  /**
   * Supprime un modèle de la base de données
   * Note: La suppression peut échouer si le modèle est utilisé par des véhicules (protection CASCADE)
   * @param id Identifiant du modèle à supprimer
   * @returns Observable vide (void)
   */
  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}/`);
  }
}
