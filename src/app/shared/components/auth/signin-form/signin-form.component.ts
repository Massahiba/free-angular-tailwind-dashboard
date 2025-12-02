import { CommonModule } from '@angular/common';
import { Component, OnInit, OnDestroy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

import { LabelComponent } from '../../form/label/label.component';
import { CheckboxComponent } from '../../form/input/checkbox.component';
import { ButtonComponent } from '../../ui/button/button.component';
import { InputFieldComponent } from '../../form/input/input-field.component';
import { AuthService, LoginRequest } from '../../../services/auth.service';

@Component({
  selector: 'app-signin-form',
  imports: [
    CommonModule,
    LabelComponent,
    CheckboxComponent,
    ButtonComponent,
    InputFieldComponent,
    RouterModule,
    FormsModule,
  ],
  templateUrl: './signin-form.component.html',
  styles: ``
})
export class SigninFormComponent implements OnInit, OnDestroy {

  showPassword = false;
  isChecked = false;
  
  // Form inputs
  username = '';
  password = '';
  
  // State management
  isLoading = false;
  errorMessage: string | null = null;
  
  private destroy$ = new Subject<void>();

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit() {
    // S'abonner aux changements d'état de chargement et d'erreur
    this.authService.loading$.pipe(
      takeUntil(this.destroy$)
    ).subscribe(isLoading => {
      this.isLoading = isLoading;
    });

    this.authService.error$.pipe(
      takeUntil(this.destroy$)
    ).subscribe(error => {
      this.errorMessage = error;
    });
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  togglePasswordVisibility() {
    this.showPassword = !this.showPassword;
  }

  onSignIn() {
    // Nettoyer les espaces au début et à la fin
    const cleanUsername = this.username?.trim() || '';
    const cleanPassword = this.password?.trim() || '';

    // Valider les champs
    if (!cleanUsername || !cleanPassword) {
      this.errorMessage = 'Veuillez remplir tous les champs';
      return;
    }

    // Créer la requête de login
    const credentials: LoginRequest = {
      username: cleanUsername,
      password: cleanPassword
    };

    // Appeler le service d'authentification
    this.authService.login(credentials).pipe(
      takeUntil(this.destroy$)
    ).subscribe({
      next: () => {
        // Réinitialiser le formulaire
        this.username = '';
        this.password = '';
        this.isChecked = false;
        
        // Rediriger vers le dashboard
        this.router.navigate(['/']);
      },
      error: (error) => {
        console.error('Erreur de connexion:', error);
      }
    });
  }

  /**
   * Effacer le message d'erreur
   */
  clearError() {
    this.errorMessage = null;
    this.authService.clearError();
  }
}
