<!--
Copyright 2023 - 2026 California Department of Motor Vehicles
Copyright 2023 - 2026 Digital Bazaar, Inc.

SPDX-License-Identifier: BSD-3-Clause
-->

<template>
  <div class="opencred-main-container">
    <div
      v-if="context.initError"
      class="bg-white z-10 mx-auto p-10 rounded-md max-w-3xl md:px-16
      lg:px-24 relative">
      <ErrorView
        :title="$t('exchangeErrorTitle')"
        :subtitle="$t('exchangeErrorSubtitle')"
        :message="`${$t('exchangeInitError')}: ${context.initError.message}`" />
    </div>
    <OpenCredExchange
      v-else-if="context.exchangeData?.state !== 'complete'"
      purpose="verification" />
    <CadmvMainCard
      v-else
      :title="t('verificationTitle')"
      class="opencred-main-card">
      <div class="column items-center q-gutter-y-lg q-pa-md q-pb-xl">
        <div class="col column items-center text-center text-lg text-positive">
          <q-icon
            name="fas fa-circle-check"
            size="md"
            color="positive"
            class="q-mb-sm" />
          {{t("verificationSuccess")}}
        </div>
        <SuccessDetails
          :fields="context.exchangeData?.successViewFields || []" />
        <p v-if="isPopupWindow">
          {{t("verificationDetails")}}
        </p>
        <p v-else>
          {{t("verificationSuccessNextStep")}}
        </p>
        <details
          v-for="panel in tracePanels"
          :key="panel.title"
          class="w-full"
          open>
          <summary class="cursor-pointer text-sm text-grey-7">
            {{panel.title}}
          </summary>
          <pre
            class="text-xs overflow-auto p-3 bg-grey-2 rounded mt-2"
            :style="panel.style">{{panel.json}}</pre>
        </details>
        <CadmvButton
          v-if="isPopupWindow"
          variant="primary"
          :label="t('verificationCloseBtn')"
          @click="close" />
      </div>
    </CadmvMainCard>
  </div>
</template>

<script setup>
import {CadmvButton, CadmvMainCard} from '@digitalbazaar/cadmv-ui';
import {computed} from 'vue';
import ErrorView from '../components/ErrorView.vue';
import OpenCredExchange from '../components/OpenCredExchange.vue';
import {QIcon} from 'quasar';
import SuccessDetails from '../components/SuccessDetails.vue';
import {useExchangeContext} from '../composables/useExchangeContext.js';
import {useReactiveI18n} from '../composables/useReactiveI18n.js';
import {useWindowPopup} from '../composables/useWindowPopup.js';

// Get context
const {context} = useExchangeContext();

const {t} = useReactiveI18n();

const {isPopupWindow} = useWindowPopup();

const close = () => window.close();

// OID4VP trace panels: a wallet-interop debug aid (TWDIW). The exchange
// context carries `variables` verbatim, so these render whatever the
// authorization request/response handlers recorded.
const traceJson = value => JSON.stringify(value ?? {}, null, 2);

const panelStyle = maxHeight => ({
  maxHeight,
  whiteSpace: 'pre-wrap',
  wordBreak: 'break-all'
});

const tracePanels = computed(() => {
  const variables = context.value?.exchangeData?.variables ?? {};
  // `results` is scrubbed of the presentation under the `exchange:partial`
  // scope, so the decoded VP stays empty until the wallet completes the
  // exchange.
  const presented = Object.fromEntries(
    Object.entries(variables.results ?? {})
      .map(([step, result]) => [step, result?.verifiablePresentation])
  );
  return [{
    title: 'Wallet → Server: HTTP fetch of request_uri',
    style: panelStyle('30vh'),
    json: traceJson(variables.walletAuthzFetch)
  }, {
    title: 'Server → Wallet: Authorization request (decoded)',
    style: panelStyle('40vh'),
    json: traceJson(variables.authorizationRequest)
  }, {
    title: 'Wallet → Server: vp_token submission (HTTP)',
    style: panelStyle('40vh'),
    json: traceJson(variables.walletAuthzResponse)
  }, {
    title: 'Verified credential (decoded VP)',
    style: panelStyle('50vh'),
    json: traceJson(presented)
  }];
});
</script>
