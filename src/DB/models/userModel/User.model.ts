import mongoose, { HydratedDocument } from "mongoose";
import IUser, {
  GenderEnum,
  ProviderEnum,
  RoleEnum,
  TwoStepVerificationEnum,
} from "../../../interfaces/user.interface.js";
import { generateHash } from "../../../utils/security/hash.security.js";
import { emailEvent } from "../../../utils/events/email.event.js";

const UserSchema = new mongoose.Schema<IUser>(
  {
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
    // profileImage: { type: String },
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
      enum: GenderEnum,
      default: GenderEnum.male,
    },
    role: {
      type: String,
      enum: RoleEnum,
      default: RoleEnum.user,
    },
    password: {
      type: String,
      required: function () {
        return this.provider === ProviderEnum.GOOGLE ? false : true;
      },
    },
    resetPasswordOtp: String,
    confirmEmail: Date,
    confirmEmailOTP: {
      type: String,
      required: function () {
        return this.provider === ProviderEnum.SYSTEM;
      },
    },
    oldEmailOTP: {
      type: String,
      required: function () {
        return this.provider === ProviderEnum.SYSTEM;
      },
    },
    newEmailOTP: {
      type: String,
      required: function () {
        return this.provider === ProviderEnum.SYSTEM;
      },
    },
    emailOTPExpiration: {
      type: Date,
      required: function () {
        return this.provider === ProviderEnum.SYSTEM;
      },
    },
    provider: {
      type: String,
      enum: ProviderEnum,
      default: ProviderEnum.SYSTEM,
    },
    freezedAt: Date,
    freezedBy: { type: mongoose.Schema.Types.ObjectId, ref: "user" },
    restoredAt: Date,
    restoredBy: { type: mongoose.Schema.Types.ObjectId, ref: "user" },
    twoStepVerification: {
      type: String,
      enum: TwoStepVerificationEnum,
      default: TwoStepVerificationEnum.disabled,
    },
    twoStepVerificationOtp: String,
    twoStepVerificationOTPExpiration: Date,
    friends: [{ type: mongoose.Schema.Types.ObjectId, ref: "user" }],
    blockedUsers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
  },
  {
    timestamps: true,
    toObject: { virtuals: true },
    toJSON: { virtuals: true },
    strictQuery: true,
  }
);
UserSchema.virtual("fullName")
  .set(function (value: string) {
    const [firstName, lastName] = value.split(" ") || [];
    this.set({ firstName, lastName });
  })
  .get(function () {
    return `${this.firstName} ${this.lastName}`;
  });

UserSchema.pre(
  "save",
  async function (
    this: HUserDocument & { wasNew?: boolean; otp?: string | undefined },
    next
  ) {
    this.wasNew = this.isNew || this.isModified("email");
    this.otp = this.confirmEmailOTP ? this.confirmEmailOTP : undefined;

    if (this.isModified("password")) {
      this.password = await generateHash({ plainText: this.password });
    }

    if (this.isModified("confirmEmailOTP")) {
      this.confirmEmailOTP = await generateHash({
        plainText: this.confirmEmailOTP,
      });
    }
    next();
  }
);

UserSchema.post("save", async function (doc, next) {
  const that = this as HUserDocument & {
    wasNew?: boolean;
    otp?: string | undefined;
  };

  if (that.wasNew) {
    emailEvent.emit("sendConfirmEmail", { to: this.email, otp: that.otp });
  }

  next();
});

export const UserModel =
  mongoose.models.User || mongoose.model<IUser>("User", UserSchema);
export type HUserDocument = HydratedDocument<IUser>;
