import { signerIdentity, createSignerFromKeypair, publicKey } from '@metaplex-foundation/umi';
import { createUmi as createUmiWithEndpoint } from '@metaplex-foundation/umi-bundle-defaults';
import { mplTokenMetadata, burnV1, TokenStandard } from '@metaplex-foundation/mpl-token-metadata';
import { irysUploader } from '@metaplex-foundation/umi-uploader-irys';
import bs58 from 'bs58';

export const burnNFTbyNote = async (mintAddress: string) => {
    try {
        // === Replace with your Phantom wallet base58 private key
        const base58PrivateKey = 'c5crTNcschqkuGxfRrMr7pvfgXSaR746Y5N2hjewBGtFUYQiuCUPq32TMwQ4M2Bo43vn8hTHLM3MLcXvkC4kn17'; // 👈 Replace this
        const secretKey = bs58.decode(base58PrivateKey);

        // === Setup Umi client with devnet RPC
        const umi = createUmiWithEndpoint('https://api.devnet.solana.com');
        umi.use(irysUploader());
        umi.use(mplTokenMetadata());

        const keypair = umi.eddsa.createKeypairFromSecretKey(secretKey);
        const signer = createSignerFromKeypair(umi, keypair);
        umi.use(signerIdentity(signer));
        console.log("NFT burning started!", mintAddress);

        if (!mintAddress) {
            throw new Error("Mint address is required");
        }

        const mint = publicKey(mintAddress);

        // Verify the NFT exists and user has authority
        try {
            const { signature } = await burnV1(umi, {
                mint,
                authority: umi.identity,
                tokenStandard: TokenStandard.NonFungible,
            }).sendAndConfirm(umi, {
                send: { commitment: "finalized" }
            });

            console.log("🔥NFT burned successfully!");
            return { success: true, signature };
        } catch (burnError: any) {
            if (burnError.message?.includes("Account does not exist")) {
                throw new Error("NFT does not exist at the provided address");
            }
            if (burnError.message?.includes("unauthorized")) {
                throw new Error("You don't have permission to burn this NFT");
            }
            throw burnError;
        }
    } catch (error: any) {
        const errorMessage = error.message || "Unknown error occurred while burning NFT";
        console.error("ERROR------> NFT burning failed:", errorMessage);
        return { success: false, error: errorMessage };
    }
};