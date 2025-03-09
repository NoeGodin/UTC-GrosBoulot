export const checkProperties = (object, schema) => {
    let missingAttributes = [];
    let count = 0;
    for (const key of schema) {
        if (!object.hasOwnProperty(key)) {
            missingAttributes.push(key);
            count++;
        }
    }
    if (count === 0) return undefined;
    return missingAttributes;
};

export const listToString = (list) => {
    let string = '';
    for (const item of list) {
        string += item + ', ';
    }
    return string.substring(0, string.length - 2);
}