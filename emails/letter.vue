<script setup>
const props = defineProps({
  letter: { type: Object, required: true },
  identity: { type: Object, required: true },
  bodyHtml: { type: String, required: true },
  baseCss: { type: String, required: true },
  embeddedCss: { type: String, required: true },
  mode: { type: String, default: 'auto' },
});
</script>

<template>
  <Html lang="zh-CN">
    <Head>
      <title>{{ letter.title }}</title>
      <meta name="color-scheme" :content="mode === 'auto' ? 'light dark' : `${mode} only`" />
      <meta name="supported-color-schemes" :content="mode === 'auto' ? 'light dark' : mode" />
      <component is="style" v-html="baseCss" />
      <component is="style" embed v-html="embeddedCss" />
    </Head>
    <Body>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
        <tr>
          <td class="email-bg">
            <Container :width="identity.width" class="mail" :style="`max-width: ${identity.width}px; margin: 0 auto;`">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td class="paper">
                    <h1 class="title">{{ letter.title }}</h1>
                    <p v-if="letter.subtitle" class="subtitle">{{ letter.subtitle }}</p>
                    <div class="prose" v-html="bodyHtml" />
                    <div v-if="letter.signature" class="closing">
                      <p class="signature">{{ letter.signature }}</p>
                    </div>
                  </td>
                </tr>
              </table>
            </Container>
          </td>
        </tr>
      </table>
    </Body>
  </Html>
</template>
