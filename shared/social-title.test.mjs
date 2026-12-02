import { describe, expect, it } from 'vitest'
import { socialTitle } from './social-title.js'

describe('socialTitle', () => {
  it('puts the site name first for link previews', () => {
    expect(socialTitle('Unlocking the Vault of Hereditas | The RS Guide'))
      .toBe('The RS Guide | Unlocking the Vault of Hereditas')
    expect(socialTitle('Invention')).toBe('The RS Guide | Invention')
  })

  it('leaves titles that already lead with the site name alone', () => {
    expect(socialTitle('The RS Guide | Practical RuneScape Guides'))
      .toBe('The RS Guide | Practical RuneScape Guides')
    expect(socialTitle('The RS Guide')).toBe('The RS Guide')
  })
})
