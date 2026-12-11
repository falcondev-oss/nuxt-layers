import type {
  DefaultOptions,
  DehydratedState,
  QueryClientConfig,
  VueQueryPluginOptions,
} from '@tanstack/vue-query'
import type { ObjectPlugin } from '#app'
import type { ToastOpts } from './helper/request-error'
import {
  dehydrate,
  hydrate,
  MutationCache,
  QueryCache,
  QueryClient,
  useIsFetching,
  VueQueryPlugin,
} from '@tanstack/vue-query'
import defu from 'defu'
import { useState } from '#app'
import { isRetryableError, toastAdd, toastRequestError } from './helper/request-error'

interface VueQueryNuxtPluginOptions {
  queryDefaultOptions?: DefaultOptions
  vuePluginOptions?: VueQueryPluginOptions
}

export interface CustomMeta {
  queryMeta: {
    toast?: {
      /** `false`: disable toast */
      error?: ToastOpts | false
    }
  }
  mutationMeta: {
    toast?: {
      success?: ToastOpts
      /** `false`: disable toast */
      error?: ToastOpts | false
    }
  }
}

declare module '@tanstack/vue-query' {
  interface Register extends CustomMeta {}
}

export function vueQueryPlugin(opts?: VueQueryNuxtPluginOptions) {
  return {
    name: 'vue-query',
    setup(nuxt) {
      const vueQueryState = useState<Partial<DehydratedState>>('vue-query', () => ({}))

      const queryClient = new QueryClient(
        defu<QueryClientConfig, QueryClientConfig[]>(
          { defaultOptions: opts?.queryDefaultOptions },
          {
            defaultOptions: {
              queries: {
                retry(failureCount, error) {
                  if (!isRetryableError(error)) return false

                  return failureCount < 3
                },
              },
            },
            queryCache: new QueryCache({
              onError(err, query) {
                console.error(err)
                if (query.meta?.toast?.error === false) return

                toastRequestError(err, query.meta?.toast?.error)
              },
            }),
            mutationCache: new MutationCache({
              onSuccess(_res, _input, _onMutateRes, mutation) {
                if (mutation.meta?.toast?.success) {
                  toastAdd({
                    preset: 'success',
                    ...mutation.meta.toast.success,
                  })
                }
              },
              onError(err, _input, __onMutateRes, mutation) {
                console.error(err)
                if (mutation.meta?.toast?.error === false) return

                toastRequestError(err, mutation.meta?.toast?.error)
              },
            }),
          },
        ),
      )

      const options: VueQueryPluginOptions = { queryClient, ...opts?.vuePluginOptions }
      nuxt.vueApp.use(VueQueryPlugin, options)

      if (import.meta.server) {
        nuxt.hooks.hook('app:rendered', () => {
          try {
            vueQueryState.value = dehydrate(queryClient)
          } catch (err) {
            console.error('[vue-query] dehydrating state failed:', err)
          }
        })
      }

      if (import.meta.client) {
        nuxt.hooks.hook('app:created', () => {
          try {
            hydrate(queryClient, vueQueryState.value)
          } catch (err) {
            console.error('[vue-query] hydrating state failed:', err)
          }
        })
      }

      // global nuxt loading indicator
      const loadingIndicator = useLoadingIndicator()
      const isFetching = useIsFetching()

      // only on the change between idle and fetching: every other count change used to
      // start another timer that restarted the bar after `finish()`, leaving it running
      watch(
        () => isFetching.value > 0,
        (fetching) => {
          if (fetching) loadingIndicator.start()
          else loadingIndicator.finish()
        },
      )
    },
  } satisfies ObjectPlugin
}
