import Ajv from 'ajv';
const ajv = new Ajv({removeAdditional: 'all', strict: false, allErrors: true});

ajv.addFormat('email',/^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/i)
ajv.addFormat('password', /^.{6,}$/);
ajv.addFormat('binary', /.*/);
ajv.addFormat('integer', /^\d+$/)
ajv.addFormat('boolean', /^(true|false)$/i)
ajv.addFormat('datetime', /^\d\d\d\d-\d\d?-\d\d? \d\d?:\d\d?:\d\d?$/)

const validate = async (schema: object, data: any) => {
    try {
        const validator = ajv.compile(schema);
        const valid = await validator(data);
        if(!valid)
            return ajv.errorsText(validator.errors);
        return true;
    } catch (err) {
        return err.message;
    }
}

const intValidator = (inputInt: string) => {

    inputInt = inputInt as string;

    const parsedInt = parseInt(inputInt, 10);

    if (isNaN(parsedInt)) {
        return false;
    } else {
        return true;
    }

}


export {validate, intValidator}
