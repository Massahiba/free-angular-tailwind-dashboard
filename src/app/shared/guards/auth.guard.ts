import { Injectable } from '@angular/core';
import {
  CanActivate,
  CanActivateChild,
  CanDeactivate,
  Router,
  ActivatedRouteSnapshot,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';
import { Observable } from 'rxjs';
import { map, take } from 'rxjs/operators';
import { AuthService } from '../services/auth.service';

/**
 * GUARD: Vérifier que l'utilisateur est authentifié
 * Utilisé pour protéger les routes qui nécessitent une authentification
 */
@Injectable({
  providedIn: 'root'
})
export class AuthGuard implements CanActivate {
  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): Observable<boolean | UrlTree> | Promise<boolean | UrlTree> | boolean | UrlTree {
    
    if (this.authService.isAuthenticated) {
      return true;
    }

    // Rediriger vers la page de connexion
    this.router.navigate(['/signin'], { 
      queryParams: { returnUrl: state.url } 
    });
    return false;
  }
}

/**
 * GUARD: Vérifier que l'utilisateur n'est pas authentifié
 * Utilisé pour protéger les routes d'authentification (login, register, etc.)
 */
@Injectable({
  providedIn: 'root'
})
export class NoAuthGuard implements CanActivate {
  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): Observable<boolean | UrlTree> | Promise<boolean | UrlTree> | boolean | UrlTree {
    
    if (!this.authService.isAuthenticated) {
      return true;
    }

    // Rediriger vers le dashboard si déjà connecté
    this.router.navigate(['/']);
    return false;
  }
}

/**
 * GUARD: Vérifier que l'utilisateur a le rôle d'administrateur (is_staff)
 * Utilisé pour protéger les routes d'administration
 */
@Injectable({
  providedIn: 'root'
})
export class AdminGuard implements CanActivate {
  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): Observable<boolean | UrlTree> | Promise<boolean | UrlTree> | boolean | UrlTree {
    
    const user = this.authService.currentUser;
    
    if (user && user.is_staff) {
      return true;
    }

    // Rediriger vers le dashboard si pas administrateur
    this.router.navigate(['/']);
    return false;
  }
}

/**
 * GUARD: Vérifier que l'utilisateur a le rôle de super utilisateur (is_superuser)
 * Utilisé pour protéger les routes super administrateur
 */
@Injectable({
  providedIn: 'root'
})
export class SuperuserGuard implements CanActivate {
  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): Observable<boolean | UrlTree> | Promise<boolean | UrlTree> | boolean | UrlTree {
    
    const user = this.authService.currentUser;
    
    if (user && user.is_superuser) {
      return true;
    }

    // Rediriger vers le dashboard si pas super admin
    this.router.navigate(['/']);
    return false;
  }
}

/**
 * GUARD CANACTIVATECHILD: Appliquer les mêmes vérifications aux routes enfants
 */
@Injectable({
  providedIn: 'root'
})
export class AuthGuardChild implements CanActivateChild {
  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  canActivateChild(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): Observable<boolean | UrlTree> | Promise<boolean | UrlTree> | boolean | UrlTree {
    
    if (this.authService.isAuthenticated) {
      return true;
    }

    this.router.navigate(['/signin'], { 
      queryParams: { returnUrl: state.url } 
    });
    return false;
  }
}

/**
 * GUARD: Demander une confirmation avant de quitter une route
 * Utile pour les formulaires non sauvegardés
 */
export interface CanComponentDeactivate {
  canDeactivate: () => Observable<boolean> | Promise<boolean> | boolean;
}

@Injectable({
  providedIn: 'root'
})
export class UnsavedChangesGuard implements CanDeactivate<CanComponentDeactivate> {
  
  canDeactivate(
    component: CanComponentDeactivate
  ): Observable<boolean> | Promise<boolean> | boolean {
    
    if (!component.canDeactivate) {
      return true;
    }
    
    return component.canDeactivate();
  }
}
