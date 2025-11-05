"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserModel = void 0;
const mongoose_1 = __importDefault(require("mongoose"));
const user_interface_js_1 = require("../../../interfaces/user.interface.js");
const hash_security_js_1 = require("../../../utils/security/hash.security.js");
const email_event_js_1 = require("../../../utils/events/email.event.js");
const UserSchema = new mongoose_1.default.Schema({
    firstName: {
        type: String,
        required: true,
        minLength: 2,
        maxLength: 20,
    },
    lastName: {
        type: String,
        required: true,
        minLength: 2,
        maxLength: 20,
    },
    email: {
        type: String,
        required: true,
        unique: true,
    },
    tempEmail: {
        type: String,
        unique: true,
        sparse: true,
    },
    phone: String,
    slug: { type: String, required: true, minLength: 2, maxLength: 51 },
    profileImage: {
        secure_url: { type: String },
        public_id: { type: String },
    },
    coverImages: [
        {
            secure_url: { type: String },
            public_id: { type: String },
        },
    ],
    gender: {
        type: String,
        enum: user_interface_js_1.GenderEnum,
        default: user_interface_js_1.GenderEnum.male,
    },
    role: {
        type: String,
        enum: user_interface_js_1.RoleEnum,
        default: user_interface_js_1.RoleEnum.user,
    },
    password: {
        type: String,
        required: function () {
            return this.provider === user_interface_js_1.ProviderEnum.GOOGLE ? false : true;
        },
    },
    resetPasswordOtp: String,
    confirmEmail: Date,
    confirmEmailOTP: {
        type: String,
        required: function () {
            return this.provider === user_interface_js_1.ProviderEnum.SYSTEM;
        },
    },
    oldEmailOTP: {
        type: String,
        required: function () {
            return this.provider === user_interface_js_1.ProviderEnum.SYSTEM;
        },
    },
    newEmailOTP: {
        type: String,
        required: function () {
            return this.provider === user_interface_js_1.ProviderEnum.SYSTEM;
        },
    },
    emailOTPExpiration: {
        type: Date,
        required: function () {
            return this.provider === user_interface_js_1.ProviderEnum.SYSTEM;
        },
    },
    provider: {
        type: String,
        enum: user_interface_js_1.ProviderEnum,
        default: user_interface_js_1.ProviderEnum.SYSTEM,
    },
    freezedAt: Date,
    freezedBy: { type: mongoose_1.default.Schema.Types.ObjectId, ref: "user" },
    restoredAt: Date,
    restoredBy: { type: mongoose_1.default.Schema.Types.ObjectId, ref: "user" },
    twoStepVerification: {
        type: String,
        enum: user_interface_js_1.TwoStepVerificationEnum,
        default: user_interface_js_1.TwoStepVerificationEnum.disabled,
    },
    twoStepVerificationOtp: String,
    twoStepVerificationOTPExpiration: Date,
    friends: [{ type: mongoose_1.default.Schema.Types.ObjectId, ref: "user" }],
    blockedUsers: [
        {
            type: mongoose_1.default.Schema.Types.ObjectId,
            ref: "User",
        },
    ],
}, {
    timestamps: true,
    toObject: { virtuals: true },
    toJSON: { virtuals: true },
    strictQuery: true,
});
UserSchema.virtual("fullName")
    .set(function (value) {
    const [firstName, lastName] = value.split(" ") || [];
    this.set({ firstName, lastName });
})
    .get(function () {
    return `${this.firstName} ${this.lastName}`;
});
UserSchema.pre("save", async function (next) {
    this.wasNew = this.isNew || this.isModified("email");
    this.otp = this.confirmEmailOTP ? this.confirmEmailOTP : undefined;
    if (this.isModified("password")) {
        this.password = await (0, hash_security_js_1.generateHash)({ plainText: this.password });
    }
    if (this.isModified("confirmEmailOTP")) {
        this.confirmEmailOTP = await (0, hash_security_js_1.generateHash)({
            plainText: this.confirmEmailOTP,
        });
    }
    next();
});
UserSchema.post("save", async function (doc, next) {
    const that = this;
    if (that.wasNew) {
        email_event_js_1.emailEvent.emit("sendConfirmEmail", { to: this.email, otp: that.otp });
    }
    next();
});
exports.UserModel = mongoose_1.default.models.User || mongoose_1.default.model("User", UserSchema);
