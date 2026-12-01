import { UBadge, URibbonCard, URibbonSection, USwitch } from '#components'

const tags = ['Intern', 'Priorität', 'Wartung']

const Content = () => <p class="text-muted p-4 text-sm">Inhalt</p>

export default defineSetupComponent((_: object) =>
  options(_, {
    name: 'RibbonCardSandboxPage',
    props: [],
    emits: [],
    setup: () => {
      definePageMeta({
        layout: 'shell',
        title: 'Ribbon Card Sandbox',
      })

      const showOptional = ref(false)

      return () => (
        <div class="flex flex-col gap-8 p-6">
          <USwitch
            modelValue={showOptional.value}
            onUpdate:modelValue={(value) => {
              showOptional.value = value
            }}
            label="Optionale Sections anzeigen"
          />

          <URibbonCard
            title="Bedingte Sections im Fragment"
            v-slots={vSlots(URibbonCard, {
              ribbon: () => [
                <>
                  <URibbonSection title="Kunde">Nordwind GmbH</URibbonSection>
                  {showOptional.value ? (
                    <URibbonSection title="Ansprechpartner">Tom Weinhold</URibbonSection>
                  ) : null}
                  {showOptional.value && (
                    <URibbonSection title="Telefon">0123 456789</URibbonSection>
                  )}
                  {showOptional.value ? (
                    <URibbonSection title="Status" end>
                      Aktiv
                    </URibbonSection>
                  ) : null}
                </>,
              ],
              default: () => [<Content />],
            })}
          />

          <URibbonCard
            title="Gemappte Sections im Fragment"
            v-slots={vSlots(URibbonCard, {
              ribbon: () => [
                <>
                  <URibbonSection title="Projekt">Projekte</URibbonSection>
                  {tags.map((tag) => (
                    <URibbonSection title="Tag" end>
                      <UBadge label={tag} variant="soft" />
                    </URibbonSection>
                  ))}
                </>,
              ],
              default: () => [<Content />],
            })}
          />
        </div>
      )
    },
  }),
)
