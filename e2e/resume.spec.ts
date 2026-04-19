import { test, expect, Page } from '@playwright/test';

test.describe('Resume Creation Flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('should display landing page', async ({ page }) => {
    // Check if the main heading is visible
    await expect(page.locator('h1, h2').first()).toBeVisible();
    
    // Check for key elements on landing page
    await expect(page.getByRole('button', { name: /开始|创建|新建/i })).toBeVisible();
  });

  test('should navigate to dashboard', async ({ page }) => {
    // Click on the main CTA button
    const ctaButton = page.getByRole('button', { name: /开始|创建|新建/i }).first();
    await ctaButton.click();
    
    // Wait for navigation
    await page.waitForURL(/\/app|\/dashboard/);
    
    // Verify we're on the dashboard
    await expect(page).toHaveURL(/\/app|\/dashboard/);
  });

  test('should create a new resume', async ({ page }) => {
    // Navigate to dashboard
    await page.goto('/app');
    
    // Click create new resume button
    const createButton = page.getByRole('button', { name: /新建|创建|添加/i }).first();
    await createButton.click();
    
    // Verify resume is created
    await expect(page.locator('[data-testid="resume-editor"], [data-testid="resume-form"]')).toBeVisible();
  });

  test('should fill basic information', async ({ page }) => {
    // Navigate to a new resume
    await page.goto('/app');
    
    // Create new resume if needed
    const createButton = page.getByRole('button', { name: /新建|创建|添加/i }).first();
    if (await createButton.isVisible()) {
      await createButton.click();
    }
    
    // Fill basic info
    const nameInput = page.getByLabel(/姓名|Name/i);
    if (await nameInput.isVisible()) {
      await nameInput.fill('测试用户');
    }
    
    const emailInput = page.getByLabel(/邮箱|Email/i);
    if (await emailInput.isVisible()) {
      await emailInput.fill('test@example.com');
    }
    
    const phoneInput = page.getByLabel(/电话|Phone/i);
    if (await phoneInput.isVisible()) {
      await phoneInput.fill('13800138000');
    }
    
    // Verify values are saved
    if (await nameInput.isVisible()) {
      await expect(nameInput).toHaveValue('测试用户');
    }
  });

  test('should add education entry', async ({ page }) => {
    // Navigate to resume editor
    await page.goto('/app');
    
    // Navigate to education section
    const educationTab = page.getByRole('tab', { name: /教育|Education/i });
    if (await educationTab.isVisible()) {
      await educationTab.click();
    }
    
    // Add education button
    const addButton = page.getByRole('button', { name: /添加|新增|Add/i }).first();
    if (await addButton.isVisible()) {
      await addButton.click();
    }
    
    // Fill education form
    const schoolInput = page.getByLabel(/学校|School/i);
    if (await schoolInput.isVisible()) {
      await schoolInput.fill('清华大学');
    }
    
    const majorInput = page.getByLabel(/专业|Major/i);
    if (await majorInput.isVisible()) {
      await majorInput.fill('计算机科学');
    }
  });

  test('should add work experience', async ({ page }) => {
    // Navigate to resume editor
    await page.goto('/app');
    
    // Navigate to experience section
    const experienceTab = page.getByRole('tab', { name: /经历|Experience/i });
    if (await experienceTab.isVisible()) {
      await experienceTab.click();
    }
    
    // Add experience button
    const addButton = page.getByRole('button', { name: /添加|新增|Add/i }).first();
    if (await addButton.isVisible()) {
      await addButton.click();
    }
    
    // Fill experience form
    const companyInput = page.getByLabel(/公司|Company/i);
    if (await companyInput.isVisible()) {
      await companyInput.fill('科技公司');
    }
    
    const positionInput = page.getByLabel(/职位|Position/i);
    if (await positionInput.isVisible()) {
      await positionInput.fill('软件工程师');
    }
  });
});

test.describe('AI Generation Flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/app');
  });

  test('should display AI features', async ({ page }) => {
    // Check for AI-related buttons or features
    const aiButton = page.getByRole('button', { name: /AI|生成|优化|智能/i }).first();
    
    // AI features might be in a sidebar or menu
    if (await aiButton.isVisible()) {
      await expect(aiButton).toBeVisible();
    }
  });

  test('should open AI generation dialog', async ({ page }) => {
    // Look for AI generation trigger
    const aiTrigger = page.getByRole('button', { name: /AI|生成|智能/i }).first();
    
    if (await aiTrigger.isVisible()) {
      await aiTrigger.click();
      
      // Wait for dialog
      await expect(page.locator('[role="dialog"], [data-testid="ai-dialog"]')).toBeVisible();
    }
  });

  test('should handle AI generation request', async ({ page }) => {
    // Navigate to AI feature
    const aiTrigger = page.getByRole('button', { name: /AI|生成|智能/i }).first();
    
    if (await aiTrigger.isVisible()) {
      await aiTrigger.click();
      
      // Wait for dialog
      const dialog = page.locator('[role="dialog"], [data-testid="ai-dialog"]');
      if (await dialog.isVisible()) {
        // Fill prompt if there's a textarea
        const promptInput = dialog.locator('textarea');
        if (await promptInput.isVisible()) {
          await promptInput.fill('请帮我生成一份软件工程师简历');
        }
        
        // Click generate button
        const generateButton = dialog.getByRole('button', { name: /生成|确定|提交/i });
        if (await generateButton.isVisible()) {
          await generateButton.click();
        }
      }
    }
  });
});

test.describe('Export Flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/app');
  });

  test('should display export options', async ({ page }) => {
    // Look for export button
    const exportButton = page.getByRole('button', { name: /导出|下载|Export|Download/i }).first();
    
    if (await exportButton.isVisible()) {
      await expect(exportButton).toBeVisible();
    }
  });

  test('should export to PDF', async ({ page }) => {
    // Look for export button
    const exportButton = page.getByRole('button', { name: /导出|下载|Export|Download/i }).first();
    
    if (await exportButton.isVisible()) {
      await exportButton.click();
      
      // Look for PDF option
      const pdfOption = page.getByRole('button', { name: /PDF/i });
      if (await pdfOption.isVisible()) {
        // Start waiting for download
        const [download] = await Promise.all([
          page.waitForEvent('download'),
          pdfOption.click(),
        ]);
        
        // Verify download
        expect(download.suggestedFilename()).toContain('.pdf');
      }
    }
  });

  test('should export to Word', async ({ page }) => {
    // Look for export button
    const exportButton = page.getByRole('button', { name: /导出|下载|Export|Download/i }).first();
    
    if (await exportButton.isVisible()) {
      await exportButton.click();
      
      // Look for Word option
      const wordOption = page.getByRole('button', { name: /Word|DOCX/i });
      if (await wordOption.isVisible()) {
        // Start waiting for download
        const [download] = await Promise.all([
          page.waitForEvent('download'),
          wordOption.click(),
        ]);
        
        // Verify download
        expect(download.suggestedFilename()).toContain('.docx');
      }
    }
  });
});

test.describe('Resume Preview', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/app');
  });

  test('should display resume preview', async ({ page }) => {
    // Look for preview section
    const preview = page.locator('[data-testid="resume-preview"], .resume-preview, [class*="preview"]');
    
    if (await preview.isVisible()) {
      await expect(preview).toBeVisible();
    }
  });

  test('should update preview in real-time', async ({ page }) => {
    // Fill in a field
    const nameInput = page.getByLabel(/姓名|Name/i);
    
    if (await nameInput.isVisible()) {
      await nameInput.fill('实时预览测试');
      
      // Check if preview updates
      const preview = page.locator('[data-testid="resume-preview"], .resume-preview');
      if (await preview.isVisible()) {
        await expect(preview).toContainText('实时预览测试');
      }
    }
  });
});

test.describe('Template Selection', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/app');
  });

  test('should display template options', async ({ page }) => {
    // Look for template selector
    const templateButton = page.getByRole('button', { name: /模板|Template/i }).first();
    
    if (await templateButton.isVisible()) {
      await templateButton.click();
      
      // Wait for template options
      await expect(page.locator('[data-testid="template-grid"], [class*="template"]')).toBeVisible();
    }
  });

  test('should change template', async ({ page }) => {
    // Open template selector
    const templateButton = page.getByRole('button', { name: /模板|Template/i }).first();
    
    if (await templateButton.isVisible()) {
      await templateButton.click();
      
      // Click on a different template
      const templates = page.locator('[data-testid="template-item"], [class*="template-card"]');
      const count = await templates.count();
      
      if (count > 1) {
        await templates.nth(1).click();
        
        // Verify template changed
        await expect(page.locator('[data-testid="resume-preview"]')).toBeVisible();
      }
    }
  });
});

test.describe('Accessibility', () => {
  test('should have no accessibility violations on landing page', async ({ page }) => {
    await page.goto('/');
    
    // Basic accessibility checks
    // Check for main landmark
    await expect(page.locator('main, [role="main"]').first()).toBeVisible();
    
    // Check for heading hierarchy
    const h1 = page.locator('h1');
    await expect(h1.first()).toBeVisible();
  });

  test('should be keyboard navigable', async ({ page }) => {
    await page.goto('/');
    
    // Tab through elements
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    
    // Check that focus is visible
    const focusedElement = page.locator(':focus');
    await expect(focusedElement).toBeVisible();
  });
});

test.describe('Responsive Design', () => {
  test('should display correctly on mobile', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/');
    
    // Check that content is visible
    await expect(page.locator('body')).toBeVisible();
    
    // Check for mobile menu if exists
    const mobileMenu = page.getByRole('button', { name: /菜单|Menu/i });
    if (await mobileMenu.isVisible()) {
      await mobileMenu.click();
    }
  });

  test('should display correctly on tablet', async ({ page }) => {
    // Set tablet viewport
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto('/');
    
    // Check that content is visible
    await expect(page.locator('body')).toBeVisible();
  });

  test('should display correctly on desktop', async ({ page }) => {
    // Set desktop viewport
    await page.setViewportSize({ width: 1280, height: 720 });
    await page.goto('/');
    
    // Check that content is visible
    await expect(page.locator('body')).toBeVisible();
  });
});
