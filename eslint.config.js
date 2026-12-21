import { defineConfigWithVueTs, vueTsConfigs } from '@vue/eslint-config-typescript'
import vue from 'eslint-plugin-vue'

export default defineConfigWithVueTs(
  { ignores: ['dist', 'test-results', 'playwright-report'] },
  vue.configs['flat/essential'],
  vueTsConfigs.recommended,
)
