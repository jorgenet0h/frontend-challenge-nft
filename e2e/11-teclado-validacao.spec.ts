// Item 11: navegação por teclado, foco de diálogos e validação de formulários.
import type { Locator, Page } from '@playwright/test'
import {
  ANA,
  authDialog,
  boot,
  bootCatalog,
  connectWallet,
  expect,
  isMobile,
  openCheckout,
  reviewDialog,
  test,
} from './fixtures'
import { cardList, withFilters } from './catalogo-helpers'

/** Pressiona Tab `times` vezes e confirma que o foco continua dentro de `dialog`. */
async function expectFocusTrapped(page: Page, dialog: Locator, times: number, key = 'Tab') {
  for (let i = 0; i < times; i++) {
    await page.keyboard.press(key)
    const inside = await dialog.evaluate((el) => el.contains(document.activeElement))
    expect(inside, `foco escapou do diálogo na tecla ${i + 1}`).toBe(true)
  }
}

test.describe('teclado', () => {
  test('"Pular para o conteúdo" é o primeiro foco e leva ao conteúdo principal', async ({ page }) => {
    await bootCatalog(page)
    await page.keyboard.press('Tab')
    const skip = page.getByRole('link', { name: 'Pular para o conteúdo' })
    await expect(skip).toBeFocused()
    await expect(skip).toBeInViewport()
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/#conteudo$/)
  })

  test('catálogo por teclado: card abre o detalhe com Enter e a ordenação muda com as setas', async ({ page }) => {
    await bootCatalog(page)
    const first = cardList(page).getByRole('listitem').first().getByRole('link')
    await first.focus()
    await expect(first).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/\/nft\/nft-001$/)
    await page.goBack()
    await expect(cardList(page)).toBeVisible()

    await withFilters(page, async (root) => {
      const scope = isMobile(page) ? root : page
      const sort = scope.getByRole('combobox', { name: 'Ordenar por' })
      await sort.focus()
      await page.keyboard.press('Enter')
      await expect(page.getByRole('listbox')).toBeVisible()
      await expect(page.getByRole('option', { name: 'Listados recentemente' })).toBeFocused()
      await page.keyboard.press('ArrowDown')
      await expect(page.getByRole('option', { name: 'Menor preço' })).toBeFocused()
      await page.keyboard.press('Enter')
      await expect(page.getByRole('listbox')).toBeHidden()
    })
    await expect(page).toHaveURL(/sort=/)
  })
})

test.describe('foco de diálogos', () => {
  test('modal de login: foco vai ao primeiro campo, fica preso, Escape fecha e o foco volta', async ({ page }) => {
    await bootCatalog(page)
    let opener: Locator
    if (isMobile(page)) {
      opener = page.getByRole('button', { name: 'Abrir menu' })
      await opener.focus()
      await page.keyboard.press('Enter')
      const menu = page.getByRole('dialog', { name: 'Menu' })
      await menu.getByRole('button', { name: 'Entrar' }).focus()
      await page.keyboard.press('Enter')
    } else {
      opener = page.getByRole('banner').getByRole('button', { name: 'Entrar' })
      await opener.focus()
      await page.keyboard.press('Enter')
    }
    const dialog = authDialog(page)
    await expect(dialog).toBeVisible()
    await expect(dialog.locator('#login-email')).toBeFocused()

    await expectFocusTrapped(page, dialog, 14)
    await expectFocusTrapped(page, dialog, 14, 'Shift+Tab')

    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    if (!isMobile(page)) await expect(opener).toBeFocused()
    else await expect(page.locator('#conteudo')).toBeFocused()
  })

  test('revisão do pedido: foco entra no diálogo, fica preso e Escape devolve o foco à página', async ({ page }) => {
    await openCheckout(page)
    await connectWallet(page)
    const confirm = page.getByRole('button', { name: 'Confirmar compra' })
    await confirm.focus()
    await page.keyboard.press('Enter')
    const review = reviewDialog(page)
    await expect(review).toBeVisible()
    await expectFocusTrapped(page, review, 8)
    await page.keyboard.press('Escape')
    await expect(review).toBeHidden()
    await expect(page).toHaveURL(/\/checkout$/)
  })

  test('menu móvel/menu do usuário abre e fecha por teclado', async ({ page }) => {
    await bootCatalog(page)
    if (isMobile(page)) {
      const trigger = page.getByRole('button', { name: 'Abrir menu' })
      await trigger.focus()
      await page.keyboard.press('Enter')
      const menu = page.getByRole('dialog', { name: 'Menu' })
      await expect(menu).toBeVisible()
      await expectFocusTrapped(page, menu, 8)
      await page.keyboard.press('Escape')
      await expect(menu).toBeHidden()
      await expect(trigger).toBeFocused()
    } else {
      await page.getByRole('button', { name: 'Buscar', exact: true }).focus()
      await page.keyboard.press('Enter')
      const box = page.getByRole('searchbox', { name: 'Buscar NFTs' })
      await expect(box).toBeFocused()
      await page.keyboard.press('Escape')
      await expect(box).toBeHidden()
    }
  })
})

test.describe('validação de formulários', () => {
  test('login vazio: erros associados aos campos e foco no primeiro inválido', async ({ page }) => {
    await bootCatalog(page)
    if (isMobile(page)) {
      await page.getByRole('button', { name: 'Abrir menu' }).click()
      await page.getByRole('dialog', { name: 'Menu' }).getByRole('button', { name: 'Entrar' }).click()
    } else {
      await page.getByRole('banner').getByRole('button', { name: 'Entrar' }).click()
    }
    const dialog = authDialog(page)
    await dialog.locator('form button[type=submit]').click()
    const email = dialog.locator('#login-email')
    const password = dialog.locator('#login-password')
    await expect(email).toHaveAttribute('aria-invalid', 'true')
    await expect(password).toHaveAttribute('aria-invalid', 'true')
    await expect(email).toBeFocused()
    await expect(password).toHaveAccessibleDescription('Informe a senha')

    // E-mail em formato inválido é apontado; corrigir tudo e Enter no teclado autentica.
    await email.fill('sem-arroba')
    await password.fill(ANA.password)
    await password.press('Enter')
    await expect(dialog.getByText('E-mail inválido')).toBeVisible()
    await email.fill(ANA.email)
    await password.press('Enter')
    await expect(dialog).toBeHidden()
  })

  test('cadastro: senha fraca e confirmação divergente', async ({ page }) => {
    await boot(page, { path: '/?auth=register' })
    const dialog = authDialog(page)
    await expect(dialog.locator('#register-email')).toBeVisible()
    await dialog.locator('#register-name').fill('Pessoa')
    await dialog.locator('#register-email').fill('pessoa@example.com')
    await dialog.locator('#register-password').fill('abc')
    await dialog.locator('#register-confirm').fill('xyz')
    await dialog.locator('form button[type=submit]').click()
    await expect(dialog.getByText('A senha deve ter ao menos 8 caracteres')).toBeVisible()
    await expect(dialog.getByText('As senhas não conferem')).toBeVisible()
    await expect(dialog.locator('#register-confirm')).toHaveAttribute('aria-invalid', 'true')
  })

  test('faixa de preço do catálogo rejeita valor que não é ETH e bloqueia "Aplicar"', async ({ page }) => {
    await bootCatalog(page)
    await withFilters(page, async (root) => {
      await root.getByLabel('Mínimo (ETH)').fill('abc')
      await expect(root.getByText('Use um valor em ETH, como 0.50')).toBeVisible()
      await expect(root.getByLabel('Mínimo (ETH)')).toHaveAttribute('aria-invalid', 'true')
      await expect(root.getByRole('button', { name: 'Aplicar' })).toBeDisabled()
      await root.getByLabel('Mínimo (ETH)').fill('0.50')
      await expect(root.getByRole('button', { name: 'Aplicar' })).toBeEnabled()
    })
  })

  test('pagamento: dados do colecionador inválidos impedem a revisão e são anunciados', async ({ page }) => {
    await openCheckout(page)
    await connectWallet(page)
    const name = page.getByRole('textbox', { name: /^Nome de exibição/ })
    await name.fill('A')
    await page.getByRole('button', { name: 'Confirmar compra' }).click()
    await expect(page.getByText('Informe ao menos 2 caracteres')).toBeVisible()
    await expect(name).toHaveAttribute('aria-invalid', 'true')
    await expect(reviewDialog(page)).toBeHidden()

    await name.fill('Ana Silva')
    await page.getByRole('button', { name: 'Confirmar compra' }).click()
    await expect(reviewDialog(page)).toBeVisible()
  })

  test('pagamento bloqueado sem conexão da carteira explica o motivo', async ({ page }) => {
    await openCheckout(page)
    const confirm = page.getByRole('button', { name: 'Confirmar compra' })
    await expect(confirm).toBeDisabled()
    await expect(confirm).toHaveAccessibleDescription('Conecte a carteira para continuar.')
  })
})
