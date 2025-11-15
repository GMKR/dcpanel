// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-11-14',
  devtools: { enabled: true },
  modules: ['@nuxt/eslint', '@nuxt/ui', '@vueuse/nuxt'],
  css: ['~/assets/css/main.css'],
  colorMode: {
    preference: 'dark',
    fallback: 'dark',
    dataValue: 'dark'
  },
  $development: {
    runtimeConfig: {
      database: {
        url: "file:.data/db.sqlite",
        logger: true,
      }
    }
  },
  runtimeConfig: {
    database: {
      url: "",
      logger: false,
    },
    user: {
      username: "admin",
      password: "admin",
    }
  },
  experimental: {
    typedPages: true,
  }
})
