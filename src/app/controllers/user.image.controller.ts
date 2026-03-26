import {RequestHandler} from "express";
import Logger from "../../config/logger";
import {intValidator} from "../services/validator";
import {updateUserImage, deleteUserImageExecute, viewUserDetails, getUserImageExecute, getUserIdFromToken} from "../models/user.model";
import fs from "mz/fs";


const getImage: RequestHandler = async (req, res): Promise<void> => {

    // const inputUserId = req.params.id as string;
    //
    // if (!intValidator(inputUserId) ) {
    //     res.status(400).send();
    //     return;
    // }

    const inputUserId = parseInt(req.params.id as string , 10);

    if (isNaN(inputUserId) ) {
        res.status(400).send();
        return;
    }

    try {

        const checkUserInDb = await viewUserDetails(inputUserId);
        if (checkUserInDb.length === 0) {
            res.status(404).send();
            return;
        }

        const retrievedImage = await getUserImageExecute(inputUserId);
        if (retrievedImage === null) {
            res.status(404).send();
            return;
        } else {
            const pathToImage =  `./storage/images/${retrievedImage}`;
            res.status(200).sendFile(pathToImage, { root: '.' });
            return;
        }

    } catch (error) {
        Logger.error(error);
        res.statusMessage = "Internal Server Error";
        res.status(500).send();
    }
}

const deleteImage: RequestHandler = async (req, res): Promise<void> => {
    //
    // const inputUserId = req.params.id as string;
    // if (!intValidator(inputUserId) ) {
    //     res.status(400).send();
    //     return;
    // }

    const inputUserId = parseInt(req.params.id as string , 10);

    if (isNaN(inputUserId) ) {
        res.status(400).send();
        return;
    }

    try {

        const token = req.headers['x-authorization'] as string;
        const userIdRetrievedByToken = await getUserIdFromToken(token);
        if (userIdRetrievedByToken === null) {
            res.status(401).send();
            return;
        }

        const checkUserInDb = await viewUserDetails(inputUserId);
        if (checkUserInDb.length === 0) {
            res.status(404).send();
            return;
        }

        const retrievedImage = await getUserImageExecute(inputUserId);
        if (retrievedImage === null) {
            res.status(404).send();
            return;
        }
        
        if (userIdRetrievedByToken !== inputUserId ) {
            res.status(403).send();
            return;
        }

        try {
            await fs.unlink(`./storage/images/${retrievedImage}`);
        } catch {

        }
        await deleteUserImageExecute(inputUserId);
        res.status(200).send();

    } catch (error) {
        Logger.error(error);
        res.statusMessage = "Internal Server Error";
        res.status(500).send();
    }
}

const setImage: RequestHandler = async (req, res): Promise<void> => {

    // const inputUserId = req.params.id as string;
    const imageTypeProvided = req.headers['content-type'] as string;
    
    // if (!intValidator(inputUserId) ) {
    //     res.status(400).send();
    //     return;
    // }

    const inputUserId = parseInt(req.params.id as string , 10);

    if (isNaN(inputUserId) ) {
        res.status(400).send();
        return;
    }

    const acceptableImageFileFormatsList = ['image/png','image/jpeg','image/gif'];
    if (!acceptableImageFileFormatsList.includes(imageTypeProvided)) {
        res.status(400).send();
        return;
    }

    try {
        
        const checkUserInDb = await viewUserDetails(inputUserId);
        if (checkUserInDb.length === 0) {
            res.status(404).send();
            return;
        }

        const token = req.headers['x-authorization'] as string;
        const userIdRetrievedByToken = await getUserIdFromToken(token);
        if (userIdRetrievedByToken === null) {
            res.status(401).send();
            return;
        }

        if (userIdRetrievedByToken !== inputUserId ) {
            res.status(403).send();
            return;
        }

        const retrievedImage = await getUserImageExecute(inputUserId);
        const newImageFileName='user_'+String(inputUserId)+'.'+imageTypeProvided.replace('image/', '');
        await fs.writeFile(`./storage/images/${newImageFileName}`, req.body);

        if (retrievedImage === null) {
            await updateUserImage(inputUserId , newImageFileName);
            res.status(201).send();
            return;

        } else {

            try {
                await fs.unlink(`./storage/images/${retrievedImage}`);
            } catch {
            }
            await updateUserImage(inputUserId, newImageFileName);
            res.status(200).send();
            return;
        }

    } catch (error) {
        Logger.error(error);
        res.statusMessage = "Internal Server Error";
        res.status(500).send();
    }
}

export {getImage, setImage, deleteImage}
