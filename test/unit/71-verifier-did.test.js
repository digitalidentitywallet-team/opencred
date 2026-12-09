/*!
 * Copyright 2023 - 2026 California Department of Motor Vehicles
 * Copyright 2023 - 2026 Digital Bazaar, Inc.
 *
 * SPDX-License-Identifier: BSD-3-Clause
 */
import {
  canonicalJwkJcsPubDid, decodeJwkJcsPubDidKey
} from '../../lib/did/jwk-jcs-pub.js';
import {exportJWK, exportSPKI, generateKeyPair} from 'jose';
import {encode as base58Encode} from 'base58-universal';
import expect from 'expect.js';
import {getVerifierDids} from '../../lib/verifier-did.js';

// Independent W3C did:key (p256-pub, multicodec 0x1200 = varint 80 24) encoder:
// compressed point = (02|03) || x. Mirrors the app-sdk's generateW3CDidFromJwk.
const w3cDidFromJwk = jwk => {
  const x = Buffer.from(jwk.x, 'base64url');
  const y = Buffer.from(jwk.y, 'base64url');
  const prefix = (y[y.length - 1] & 1) === 0 ? 0x02 : 0x03;
  const bytes = Uint8Array.from([0x80, 0x24, prefix, ...x]);
  return `did:key:z${base58Encode(bytes)}`;
};

const makeSigningKey = async purpose => {
  const {publicKey} = await generateKeyPair('ES256', {extractable: true});
  return {
    jwk: await exportJWK(publicKey),
    key: {
      id: 'k1',
      type: 'ES256',
      purpose,
      publicKeyPem: await exportSPKI(publicKey)
    }
  };
};

describe('getVerifierDids', () => {
  const baseUri = 'https://verifier.example.com';

  it('returns did:web and both did:key forms for the authz key', async () => {
    const {jwk, key} = await makeSigningKey(['authorization_request']);
    const result = await getVerifierDids({baseUri, signingKeys: [key]});
    expect(result.web).to.be('did:web:verifier.example.com');
    expect(result.keyEu).to.be(canonicalJwkJcsPubDid({jwk}));
    expect(result.keyEu.startsWith('did:key:z2dm')).to.be(true);
    expect(result.keyW3c).to.be(w3cDidFromJwk(jwk));
    expect(result.keyW3c.startsWith('did:key:zDn')).to.be(true);
  });

  it('EU did:key decodes back to the signing key', async () => {
    const {jwk, key} = await makeSigningKey(['authorization_request']);
    const {keyEu} = await getVerifierDids({baseUri, signingKeys: [key]});
    const resolved = await decodeJwkJcsPubDidKey({did: keyEu});
    expect(resolved.jwk.x).to.be(jwk.x);
    expect(resolved.jwk.y).to.be(jwk.y);
  });

  it('ignores keys without the authorization_request purpose', async () => {
    const {key} = await makeSigningKey(['id_token']);
    const result = await getVerifierDids({baseUri, signingKeys: [key]});
    expect(result).to.eql({web: 'did:web:verifier.example.com'});
  });

  it('returns only did:web when no signing keys are configured', async () => {
    const result = await getVerifierDids({baseUri});
    expect(result).to.eql({web: 'did:web:verifier.example.com'});
  });

  it('returns only did:web when the key is unusable', async () => {
    const result = await getVerifierDids({
      baseUri,
      signingKeys: [{
        purpose: ['authorization_request'],
        type: 'ES256',
        publicKeyPem: 'not a pem'
      }]
    });
    expect(result).to.eql({web: 'did:web:verifier.example.com'});
  });
});
