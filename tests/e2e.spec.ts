import { test, expect } from '@playwright/test';

// TODO: Install Playwright and configure properly
// End-to-end tests for the booking flow

test.describe('Medical Booking Flow', () => {
  const testSlug = 'test-clinic';

  test('complete booking flow', async ({ page }) => {
    // Navigate to clinic booking page
    await page.goto(`/c/${testSlug}`);

    // Step 1: Select service
    await expect(page.locator('h2')).toContainText('Escolha o serviço');
    await page.click('[data-testid="service-card"]:first-child');

    // Step 2: Select doctor
    await expect(page.locator('h2')).toContainText('Escolha o médico');
    await page.click('[data-testid="doctor-card"]:first-child');

    // Step 3: Select time slot
    await expect(page.locator('h2')).toContainText('Escolha o horário');
    await page.click('[data-testid="slot-card"]:first-child');

    // Step 4: Fill patient form
    await expect(page.locator('h2')).toContainText('Seus dados');
    
    await page.fill('[data-testid="patient-name"]', 'Test Patient');
    await page.fill('[data-testid="patient-cpf"]', '123.456.789-01');
    await page.fill('[data-testid="patient-phone"]', '(11) 99999-9999');
    await page.fill('[data-testid="patient-email"]', 'test@example.com');
    await page.fill('[data-testid="patient-notes"]', 'Test booking notes');

    // Submit form
    await page.click('[data-testid="confirm-booking"]');

    // Verify success page
    await expect(page.locator('h1')).toContainText('Agendamento Confirmado');
    await expect(page.url()).toContain('/obrigado');
  });

  test('cancel booking flow', async ({ page }) => {
    // Navigate to my appointments page
    await page.goto(`/c/${testSlug}/meus-agendamentos`);

    // Enter CPF
    await page.fill('[data-testid="cpf-input"]', '123.456.789-01');
    await page.click('[data-testid="search-appointments"]');

    // Cancel appointment if it exists
    const cancelButton = page.locator('[data-testid="cancel-appointment"]');
    if (await cancelButton.isVisible()) {
      await cancelButton.click();
      await page.click('[data-testid="confirm-cancel"]');
      
      await expect(page.locator('[data-testid="success-message"]')).toBeVisible();
    }
  });

  test('should handle invalid clinic slug', async ({ page }) => {
    await page.goto('/c/invalid-clinic-slug');
    
    // Should redirect to 404 or show error
    await expect(page.locator('text=not found')).toBeVisible();
  });

  test('form validation', async ({ page }) => {
    await page.goto(`/c/${testSlug}`);

    // Navigate through steps to form
    await page.click('[data-testid="service-card"]:first-child');
    await page.click('[data-testid="doctor-card"]:first-child');
    await page.click('[data-testid="slot-card"]:first-child');

    // Try to submit empty form
    await page.click('[data-testid="confirm-booking"]');

    // Should show validation errors
    await expect(page.locator('text=obrigatório')).toBeVisible();
  });
});
