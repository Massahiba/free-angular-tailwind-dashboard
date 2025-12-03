import { Component, Input, forwardRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, NG_VALUE_ACCESSOR, ControlValueAccessor } from '@angular/forms';

@Component({
  selector: 'app-form-field',
  standalone: true,
  imports: [CommonModule, FormsModule],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => FormFieldComponent),
      multi: true
    }
  ],
  template: `
    <div class="space-y-2">
      <label 
        *ngIf="label" 
        [for]="id"
        class="block text-sm font-medium text-gray-900 dark:text-white"
      >
        {{ label }} <span *ngIf="required" class="text-red-500">*</span>
      </label>
      
      @if (type === 'textarea') {
        <textarea
          [id]="id"
          [(ngModel)]="value"
          [placeholder]="placeholder"
          [disabled]="disabled"
          [rows]="rows"
          (blur)="onTouched()"
          class="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500 dark:bg-gray-800 dark:text-white transition"
          [class.border-gray-300]="!error"
          [class.dark:border-gray-700]="!error"
          [class.border-red-500]="error"
        ></textarea>
      } @else if (type === 'select') {
        <select
          [id]="id"
          [(ngModel)]="value"
          [disabled]="disabled"
          (blur)="onTouched()"
          class="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500 dark:bg-gray-800 dark:text-white transition"
          [class.border-gray-300]="!error"
          [class.dark:border-gray-700]="!error"
          [class.border-red-500]="error"
        >
          <option value="" *ngIf="placeholder">{{ placeholder }}</option>
          <ng-content select="option"></ng-content>
        </select>
      } @else if (type === 'checkbox') {
        <div class="flex items-center gap-3">
          <input
            [id]="id"
            type="checkbox"
            [(ngModel)]="value"
            [disabled]="disabled"
            (blur)="onTouched()"
            class="w-4 h-4 rounded border-gray-300 dark:border-gray-700 focus:ring-2 focus:ring-brand-500"
          />
          <label *ngIf="checkboxLabel" [for]="id" class="text-sm font-medium text-gray-900 dark:text-white cursor-pointer">
            {{ checkboxLabel }}
          </label>
        </div>
      } @else {
        <input
          [id]="id"
          [type]="type"
          [(ngModel)]="value"
          [placeholder]="placeholder"
          [disabled]="disabled"
          [min]="min"
          [max]="max"
          [step]="step"
          (blur)="onTouched()"
          class="w-full px-3 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-brand-500 dark:bg-gray-800 dark:text-white transition"
          [class.border-gray-300]="!error"
          [class.dark:border-gray-700]="!error"
          [class.border-red-500]="error"
        />
      }
      
      <p *ngIf="error" class="text-red-500 text-sm">{{ error }}</p>
      <p *ngIf="hint && !error" class="text-gray-500 text-sm dark:text-gray-400">{{ hint }}</p>
    </div>
  `
})
export class FormFieldComponent implements ControlValueAccessor {
  @Input() label = '';
  @Input() id = '';
  @Input() type: 'text' | 'email' | 'password' | 'number' | 'date' | 'time' | 'tel' | 'textarea' | 'select' | 'checkbox' = 'text';
  @Input() placeholder = '';
  @Input() error = '';
  @Input() hint = '';
  @Input() required = false;
  @Input() disabled = false;
  @Input() rows = 3;
  @Input() min: number | string = '';
  @Input() max: number | string = '';
  @Input() step: number | string = '';
  @Input() checkboxLabel = '';

  private _value: any = '';
  onChange: any = () => {};
  onTouched: any = () => {};

  get value(): any {
    return this._value;
  }

  set value(val: any) {
    this._value = val;
    this.onChange(val);
  }

  writeValue(value: any): void {
    this._value = value;
  }

  registerOnChange(fn: any): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: any): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled = isDisabled;
  }
}
