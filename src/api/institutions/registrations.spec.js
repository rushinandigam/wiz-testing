const { test, expect } = require("@playwright/test");
const {
    createInstitution,
    institutions,
} = require("../../data/mock-institutions");

const API_BASE_URL = process.env.API_BASE_URL;




if (!API_BASE_URL) {
    throw new Error("API_BASE_URL is not configured in .env");
}



const registrationPath =
    `${API_BASE_URL.replace(/\/$/, "")}/institutions/registrations`;

// Standard Wiz error response validation
async function expectWizError(response, expectedStatus) {
    expect(response.status()).toBe(expectedStatus);

    const error = await response.json();

    console.log("HTTP Status:", response.status());
    console.log("API Status:", error.status);
    console.log("Message:", error.message);

    expect(typeof error.status).toBe("string");
    expect(typeof error.message).toBe("string");

    expect(
        error.body === null ||
        (
            typeof error.body === "object" &&
            !Array.isArray(error.body)
        )
    ).toBeTruthy();

    return error;
}

// Validate successful registration response
async function expectSuccessfulRegistration(response, registration) {
    expect(response.status()).toBe(201);

    const result = await response.json();

    expect(result.status).toBe(0);
    expect(result.message).toBe("Institution registered");

    const { institution, head, email_delivery } = result.body;

    expect(institution).toMatchObject({
        name: registration.institution.name,
        address: registration.institution.address,
        city: registration.institution.city,
        pincode: registration.institution.pincode,
        active: true,
        plan: {
            name: "Free",
        },
        deactivated_at: null,
    });

    expect(typeof institution.iid).toBe("number");
    expect(institution.iid).toBeGreaterThan(0);

    expect(typeof institution.plan.pid).toBe("number");
    expect(typeof institution.plan.users).toBe("number");
    expect(typeof institution.plan.groups).toBe("number");
    expect(typeof institution.plan.topics).toBe("number");

    expect(institution.created_at).toBeTruthy();
    expect(institution.subscribed_at).toBeTruthy();
    expect(institution.valid_till).toBeTruthy();

    expect(
        new Date(institution.valid_till).getTime()
    ).toBeGreaterThan(
        new Date(institution.subscribed_at).getTime()
    );

    expect(head).toMatchObject({
        uid: registration.head.email,
        name: registration.head.name,
        email: registration.head.email,
        phone: registration.head.phone,
        attributes: registration.head.attributes ?? {},
        role: "head",
        active: true,
        must_change_pwd: true,
        deactivated_at: null,
    });

    expect(head.registered_at).toBeTruthy();

    expect(["accepted", "failed"]).toContain(email_delivery);

    expect(head).not.toHaveProperty("password");
    expect(head).not.toHaveProperty("temporary_password");

    return result;
}

// --------------------------------------------------
// POSITIVE TEST CASES
// --------------------------------------------------

test.describe("Institution Registration - Positive (@positive)", () => {

    for (let i = 0; i < 5; i++) {
        test(`registers institution successfully - case ${i + 1}`, async ({ request }) => {
            const registration = createInstitution();

            const response = await request.post(registrationPath, {
                data: registration,
            });

            await expectSuccessfulRegistration(response, registration);
        });
    }

    test("registers institution without optional head.attributes", async ({ request }) => {

        const registration = createInstitution();

        delete registration.head.attributes;

        const response = await request.post(registrationPath, {
            data: registration,
        });

        console.log("HTTP Status:", response.status());
        console.log("API Response:", JSON.stringify(response, null, 2));

        await expectSuccessfulRegistration(response, registration);
    });
});

// --------------------------------------------------
// NEGATIVE TEST CASES
// --------------------------------------------------

test.describe("Institution Registration - Validation (@negative)", () => {

    const missingFields = [
        ["institution.name", (data) => delete data.institution.name],
        ["institution.address", (data) => delete data.institution.address],
        ["institution.city", (data) => delete data.institution.city],
        ["institution.pincode", (data) => delete data.institution.pincode],
        ["head.name", (data) => delete data.head.name],
        ["head.email", (data) => delete data.head.email],
        ["head.phone", (data) => delete data.head.phone],
    ];

    for (const [field, removeField] of missingFields) {

        test(`rejects missing ${field}`, async ({ request }) => {

            const registration = createInstitution();

            removeField(registration);

            const response = await request.post(registrationPath, {
                data: registration,
            });

            await expectWizError(response, 400);
        });
    }

    test("rejects an empty JSON object", async ({ request }) => {

        const response = await request.post(registrationPath, {
            data: {},
        });

        await expectWizError(response, 400);
    });

    test("rejects an invalid email address", async ({ request }) => {

        const registration = createInstitution();

        registration.head.email = "invalid-email";

        const response = await request.post(registrationPath, {
            data: registration,
        });

        await expectWizError(response, 400);
    });

    const invalidFields = [
        ["institution.name", (data) => data.institution.name = 123],
        ["institution.address", (data) => data.institution.address = 123],
        ["institution.city", (data) => data.institution.city = 123],
        ["institution.pincode", (data) => data.institution.pincode = 534001],
        ["head.name", (data) => data.head.name = 123],
        ["head.email", (data) => data.head.email = 123],
        ["head.phone", (data) => data.head.phone = 9000001001],
        ["head.attributes", (data) => data.head.attributes = "invalid"],
    ];

    for (const [field, makeInvalid] of invalidFields) {

        test(`rejects invalid type for ${field}`, async ({ request }) => {

            const registration = createInstitution();

            makeInvalid(registration);

            const response = await request.post(registrationPath, {
                data: registration,
            });

            await expectWizError(response, 400);
        });
    }

    test("rejects non-JSON request", async ({ request }) => {

        const response = await request.post(registrationPath, {
            data: JSON.stringify(createInstitution()),
            headers: {
                "content-type": "text/plain",
            },
        });

        await expectWizError(response, 415);
    });

    test("rejects unknown attributes", async ({ request }) => {

        const registration = createInstitution();

        registration.institution.unknown = "random-extra-attribute";

        const response = await request.post(registrationPath, {
            data: registration,
        });

        // Expected from the API documentation.
        await expectWizError(response, 400);
    });
});

// --------------------------------------------------
// DUPLICATE / CONFLICT TEST CASES
// --------------------------------------------------

test.describe("Institution Registration - Conflict (@edge)", () => {

    test("rejects duplicate institution registration", async ({ request }) => {

        const registration = createInstitution();

        const firstResponse = await request.post(registrationPath, {
            data: registration,
        });

        await expectSuccessfulRegistration(firstResponse, registration);

        const duplicateResponse = await request.post(registrationPath, {
            data: registration,
        });

        await expectWizError(duplicateResponse, 409);
    });

    test("rejects duplicate Head email / UID", async ({ request }) => {

        const firstRegistration = createInstitution();

        const firstResponse = await request.post(registrationPath, {
            data: firstRegistration,
        });

        await expectSuccessfulRegistration(firstResponse, firstRegistration);

        const secondRegistration = createInstitution();

        // Same Head email, different institution
        secondRegistration.head.email = firstRegistration.head.email;

        const secondResponse = await request.post(registrationPath, {
            data: secondRegistration,
        });

        await expectWizError(secondResponse, 409);
    });
});
