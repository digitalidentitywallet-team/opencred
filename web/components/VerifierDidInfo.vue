<!--
 - Copyright 2023 - 2026 California Department of Motor Vehicles
 - Copyright 2023 - 2026 Digital Bazaar, Inc.
 -
 - SPDX-License-Identifier: BSD-3-Clause
-->
<template>
  <details
    v-if="rows.length > 0"
    class="verifier-did-info text-caption">
    <summary class="cursor-pointer">
      Verifier DID
    </summary>
    <div
      v-for="row in rows"
      :key="row.label"
      class="q-mt-sm">
      <div class="text-weight-bold">
        {{row.label}}
      </div>
      <code style="word-break: break-all;">{{row.value}}</code>
      <a
        href="#"
        class="q-ml-sm"
        @click.prevent="copy(row.value)">
        {{copied === row.value ? 'Copied' : 'Copy'}}
      </a>
    </div>
    <div class="q-mt-sm text-grey-7">
      Display only. Showing an identifier here does not mean it is registered
      in any trust list.
    </div>
  </details>
</template>

<script setup>
import {computed, ref} from 'vue';
import {copyToClipboard} from 'quasar';

const props = defineProps({
  verifierDid: {
    type: Object,
    default: undefined
  }
});

const copied = ref('');

// Labels name the encoding so the EU and W3C did:key forms of the same key
// cannot be mistaken for two different verifiers.
const rows = computed(() => {
  const dids = props.verifierDid ?? {};
  return [
    {label: 'did:web (client_id)', value: dids.web},
    {label: 'did:key (EU, jwk_jcs-pub)', value: dids.keyEu},
    {label: 'did:key (W3C, p256-pub)', value: dids.keyW3c}
  ].filter(row => row.value);
});

const copy = async value => {
  await copyToClipboard(value);
  copied.value = value;
};
</script>
