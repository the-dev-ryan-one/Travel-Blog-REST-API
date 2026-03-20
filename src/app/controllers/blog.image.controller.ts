import Logger from "../../config/logger";
import {RequestHandler} from "express";
import {intValidator} from "../services/validator";
import {getUserIdFromToken, getUserImageExecute, updateUserImage, viewUserDetails} from "../models/user.model";
import {
    checkBlogIdExistsHelper,
    getBlogImageExecute,
    getUserIdOfBlogCreator,
    updateBlogImage
} from "../models/blog.model";
import fs from "mz/fs";

export const getBlogImage: RequestHandler = async (req, res): Promise<void> => {

    const inputBlogId = req.params.id as string;

    if (!intValidator(inputBlogId) ) {
        res.status(400).send("Bad Request");
        return;
    }

    try {

        const checkBlogInDb = await checkBlogIdExistsHelper(inputBlogId);
        if (!checkBlogInDb) {
            res.status(404).send("Not Found. No blog with id");
            return;
        }

        const retrievedImage = await getBlogImageExecute(inputBlogId);
        if (retrievedImage === null) {
            res.status(404).send("Not Found. Blog has no image");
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

export const setBlogImage: RequestHandler = async (req, res): Promise<void> => {

    const inputBlogId = req.params.id as string;
    const imageTypeProvided = req.headers['content-type'] as string;

    if (!intValidator(inputBlogId) ) {
        res.status(400).send("Bad Request. input blog ID param not valid");
        return;
    }

    const acceptableImageFileFormatsList = ['image/png','image/jpeg','image/gif'];
    if (!acceptableImageFileFormatsList.includes(imageTypeProvided)) {
        res.status(400).send("Bad Request. Invalid image supplied (possibly incorrect file type)");
        return;
    }

    try {

        const checkBlogInDb = await checkBlogIdExistsHelper(inputBlogId);
        if (!checkBlogInDb) {
            res.status(404).send("Not Found. No blog found with id");
            return;
        }

        const token = req.headers['x-authorization'] as string;
        const userIdRetrievedByToken = await getUserIdFromToken(token);
        if (userIdRetrievedByToken === null) {
            res.status(401).send("Unauthorized");
            return;
        }

        const creatorOfBlog = await getUserIdOfBlogCreator(inputBlogId);
        if (creatorOfBlog != userIdRetrievedByToken) {
            res.status(403).send("Forbidden. Only the creator of a blog can change the hero image\n");
            return;
        }

        const retrievedImage = await getBlogImageExecute(inputBlogId);
        const newImageFileName='blog_'+String(inputBlogId)+'.'+imageTypeProvided.replace('image/', '');
        await fs.writeFile(`./storage/images/${newImageFileName}`, req.body);

        if (retrievedImage === null) {
            await updateBlogImage(inputBlogId , newImageFileName);
            res.status(201).send("Created (New image created)");
            return;
        } else {
            await fs.unlink(`./storage/images/${retrievedImage}`);
            await updateBlogImage(inputBlogId, newImageFileName);
            res.status(200).send("OK (Image updated).");
            return;
        }

    } catch (error) {
        Logger.error(error);
        res.statusMessage = "Internal Server Error";
        res.status(500).send();
    }
}
