// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-11-14',
  devtools: { enabled: true },
  modules: ['@nuxt/eslint', '@nuxt/ui'],
  $development: {
    runtimeConfig: {
      database: {
        url: "./data/db.sqlite",
        logger: true,
      }
    }
  },
  runtimeConfig: {
    database: {
      url: process.env.DATABASE_URL,
      logger: process.env.DATABASE_LOGGER === 'true',
    },
    user: {
      username: "admin",
      password: "admin",
    }
  }
})
