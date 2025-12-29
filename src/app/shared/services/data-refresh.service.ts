import { Injectable } from '@angular/core';
import { Subject } from 'rxjs';

/**
 * Service pour communiquer les changements de données entre composants
 * Permet de notifier les autres composants qu'ils doivent recharger leurs données
 */
@Injectable({
  providedIn: 'root'
})
export class DataRefreshService {
  
  // Subject pour notifier les changements de conducteurs
  private conducteurRefresh$ = new Subject<void>();
  
  // Subject pour notifier les changements de missions
  private missionRefresh$ = new Subject<void>();
  
  // Subject pour notifier les changements de véhicules
  private vehiculeRefresh$ = new Subject<void>();

  constructor() {}

  /**
   * Observable pour écouter les changements de conducteurs
   */
  get onConducteurRefresh() {
    return this.conducteurRefresh$.asObservable();
  }

  /**
   * Observable pour écouter les changements de missions
   */
  get onMissionRefresh() {
    return this.missionRefresh$.asObservable();
  }

  /**
   * Observable pour écouter les changements de véhicules
   */
  get onVehiculeRefresh() {
    return this.vehiculeRefresh$.asObservable();
  }

  /**
   * Notifie tous les composants d'écoute que les conducteurs ont changé
   * (ex: après création d'une mission qui change la disponibilité)
   */
  notifyConducteurChange(): void {
    console.log('📢 [DataRefreshService] Notification: Conducteurs modifiés');
    this.conducteurRefresh$.next();
  }

  /**
   * Notifie tous les composants d'écoute que les missions ont changé
   */
  notifyMissionChange(): void {
    console.log('📢 [DataRefreshService] Notification: Missions modifiées');
    this.missionRefresh$.next();
  }

  /**
   * Notifie tous les composants d'écoute que les véhicules ont changé
   */
  notifyVehiculeChange(): void {
    console.log('📢 [DataRefreshService] Notification: Véhicules modifiés');
    this.vehiculeRefresh$.next();
  }
}
