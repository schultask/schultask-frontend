import type { Preview } from '@storybook/nextjs-vite'
import '../src/app/globals.css'
import { THEME_STORAGE_KEY } from '../src/components/theme-toggle'

const preview: Preview = {
  // ThemeToggle writes `.dark` on <html> and a theme key to localStorage —
  // global state that would leak between stories (e.g. flipping the
  // `--primary` CSS var a later story's CssCheck asserts on). Reset both
  // before every story instead of clearing localStorage/classList wholesale.
  async beforeEach() {
    document.documentElement.classList.remove('dark')
    localStorage.removeItem(THEME_STORAGE_KEY)
  },
  parameters: {
    controls: {
      matchers: {
       color: /(background|color)$/i,
       date: /Date$/i,
      },
    },

    a11y: {
      // 'todo' - show a11y violations in the test UI only
      // 'error' - fail CI on a11y violations
      // 'off' - skip a11y checks entirely
      test: 'todo'
    }
  },
};

export default preview;