import crypto from 'node:crypto';

const hash = async (password: string): Promise<string> => {
    // todo: your hashing function goes here

    return crypto.createHash("sha256").update(password).digest("hex");

}

const compare = async (password: string, comp: string): Promise<boolean> => {
    // todo: your comparison function goes here
    const hashedPassword = await hash(password);

    if (hashedPassword === comp) {
        return Promise.resolve(true)
    } else {
        return Promise.resolve(false)
    }
}

export {hash, compare}
