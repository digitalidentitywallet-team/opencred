/*!
 * Copyright 2023 - 2026 California Department of Motor Vehicles
 * Copyright 2023 - 2026 Digital Bazaar, Inc.
 *
 * SPDX-License-Identifier: BSD-3-Clause
 */
import * as EcdsaMultikey from '@digitalbazaar/ecdsa-multikey';
import {exportJWK, importSPKI} from 'jose';
import {canonicalJwkJcsPubDid} from './did/jwk-jcs-pub.js';
import {domainToDidWeb} from '../common/didWeb.js';

/**
 * Computes the verifier's identifiers for display next to the wallet QR code:
 * the did:web used as the authorization request `client_id`, plus the two
 * did:key forms of the `authorization_request` signing key (EU jwk_jcs-pub
 * `z2dm...` and W3C p256-pub `zDna...`). Display only: it does not mean any of
 * them is registered in a trust list.
 *
 * @param {object} options - Options.
 * @param {string} options.baseUri - The server base URI.
 * @param {Array<object>} [options.signingKeys] - The configured signing keys.
 * @returns {Promise<{web: string, keyEu?: string, keyW3c?: string}>} The
 *   did:web, and both did:key forms when a usable key is configured.
 */
export async function getVerifierDids({baseUri, signingKeys = []}) {
  const result = {web: domainToDidWeb(baseUri)};
  const signingKey = signingKeys.find(
    k => k.purpose?.includes('authorization_request'));
  if(!signingKey) {
    return result;
  }
  try {
    const key = await importSPKI(signingKey.publicKeyPem, signingKey.type);
    const jwk = await exportJWK(key);
    const multikey = await EcdsaMultikey.fromJwk({
      jwk: {crv: jwk.crv, kty: jwk.kty, x: jwk.x, y: jwk.y}
    });
    result.keyEu = canonicalJwkJcsPubDid({jwk});
    result.keyW3c = `did:key:${multikey.publicKeyMultibase}`;
  } catch {
    // key is unusable (e.g. not P-256): keep did:web only rather than failing
    // the whole context request
  }
  return result;
}
