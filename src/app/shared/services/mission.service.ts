import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { Direction } from './direction.service';
import { Conducteur } from './conducteur.service';
import { Vehicule } from './vehicule.service';

/**
 * Interface pour la liste des missions (vue simplifiée)
 * Utilisée pour l'affichage dans les tableaux
 */
export interface MissionList {
  id?: number;
  chef_mission: string;
  lieu: string;
  date_debut: string;
  date_fin: string;
  duree_jours?: number;              // Calculé par le backend
  direction_libelle?: string;        // Nom de la direction (lecture seule)
  vehicule_immat?: string;           // Immatriculation du véhicule (lecture seule)
  vehicule?: number;                 // ID du véhicule
  conducteur_nom?: string;           // Nom du conducteur (lecture seule)
  conducteur_prenom?: string;        // Prénom du conducteur (lecture seule)
}

/**
 * Interface pour les détails complets d'une mission
 * Utilisée pour les opérations de lecture/modification
 */
export interface MissionDetail {
  id?: number;
  date_debut: string;
  date_fin: string;
  chef_mission: string;
  lieu: string;
  // Champs de lecture (objets complets)
  direction?: Direction;
  conducteur?: Conducteur;
  vehicule?: Vehicule;
  dotations?: any;
  date_creation?: string;
  // Champs d'écriture (IDs uniquement)
  direction_id?: number;
  conducteur_id?: number;
  vehicule_id?: number;
}

/**
 * Interface pour créer/modifier une mission
 * Contient uniquement les champs modifiables
 */
export interface MissionPayload {
  date_debut: string;
  date_fin: string;
  chef_mission: string;
  lieu: string;
  direction_id: number;
  conducteur_id: number;
  vehicule_id: number;
}

/**
 * Interface pour la réponse paginée de l'API Django
 */
interface PaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

/**
 * Service pour gérer les opérations CRUD sur les missions
 * Communique avec l'API Django REST Framework
 */
@Injectable({
  providedIn: 'root'
})
export class MissionService {
  private apiUrl = 'http://localhost:8000/api/missions';

  constructor(private http: HttpClient) {}

  /**
   * Récupère toutes les missions (vue liste simplifiée)
   */
  getAll(): Observable<MissionList[]> {
    return this.http.get<PaginatedResponse<MissionList>>(this.apiUrl + '/')
      .pipe(map(response => response.results));
  }

  /**
   * Récupère une mission spécifique avec tous ses détails
   */
  getMissionById(id: number): Observable<MissionDetail> {
    return this.http.get<MissionDetail>(`${this.apiUrl}/${id}/`);
  }

  /**
   * Crée une nouvelle mission
   * Utilise les champs _id pour direction, conducteur, vehicule
   */
  createMission(mission: MissionPayload): Observable<MissionDetail> {
    return this.http.post<MissionDetail>(this.apiUrl + '/', mission);
  }

  /**
   * Met à jour une mission existante
   * Utilise les champs _id pour direction, conducteur, vehicule
   */
  updateMission(id: number, mission: MissionPayload): Observable<MissionDetail> {
    return this.http.put<MissionDetail>(`${this.apiUrl}/${id}/`, mission);
  }

  /**
   * Supprime une mission
   */
  deleteMission(id: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/${id}/`);
  }

  /**
   * Récupère les missions en cours
   */
  getEnCours(): Observable<MissionDetail[]> {
    return this.http.get<MissionDetail[]>(`${this.apiUrl}/en_cours/`);
  }

  /**
   * Récupère les missions terminées
   */
  getTerminees(): Observable<MissionDetail[]> {
    return this.http.get<MissionDetail[]>(`${this.apiUrl}/terminees/`);
  }

  /**
   * Récupère les missions à venir
   */
  getAVenir(): Observable<MissionDetail[]> {
    return this.http.get<MissionDetail[]>(`${this.apiUrl}/a_venir/`);
  }
}
