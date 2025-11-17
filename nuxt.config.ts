// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2025-11-14',
  devtools: { enabled: true },
  modules: [
    '@nuxt/eslint',
    '@nuxt/ui',
    '@vueuse/nuxt',
    'nuxt-auth-utils'
  ],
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
      },
      apps: {
        dir: ".apps",
      }
    },
  },
  runtimeConfig: {
    database: {
      url: "file:/var/lib/dc-panel/db.sqlite",
      logger: false,
    },
    apps: {
      dir: "/var/lib/dc-panel/apps",
    },
    auth: {
      user: {
        username: "admin",
        password: "admin",
      }
    },
    secret: {
      encryptionKey: "",
    }
  },
  experimental: {
    typedPages: true,
  }
})
