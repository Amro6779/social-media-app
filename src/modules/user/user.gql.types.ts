import {
  GraphQLEnumType,
  GraphQLID,
  GraphQLInt,
  GraphQLList,
  GraphQLObjectType,
  GraphQLString,
} from "graphql";
import { uniformGqlResponse } from "../graphql/schema.gql.interface";
import {
  GenderEnum,
  ProviderEnum,
  RoleEnum,
  TwoStepVerificationEnum,
} from "../../interfaces/user.interface";

export const GqlUserGenderEnumResponse = new GraphQLEnumType({
  name: "userGender",
  values: {
    male: { value: GenderEnum.male },
    female: { value: GenderEnum.female },
  },
});
export const GqlUserRoleEnumResponse = new GraphQLEnumType({
  name: "userRole",
  values: {
    user: { value: RoleEnum.user },
    admin: { value: RoleEnum.admin },
    superAdmin: { value: RoleEnum.superAdmin },
  },
});
export const GqlUserProviderEnumResponse = new GraphQLEnumType({
  name: "userProvider",
  values: {
    google: { value: ProviderEnum.GOOGLE },
    system: { value: ProviderEnum.SYSTEM },
  },
});
export const GqlUserTwoStepVerificationEnumResponse = new GraphQLEnumType({
  name: "userTwoStepVerification",
  values: {
    enabled: { value: TwoStepVerificationEnum.enabled },
    disabled: { value: TwoStepVerificationEnum.disabled },
  },
});

export const oneUserResponse = new GraphQLObjectType({
  name: "OneUserResponse",
  fields: {
    _id: { type: GraphQLID },
    firstName: { type: GraphQLString },
    lastName: { type: GraphQLString },
    fullName: { type: GraphQLString },
    slug: { type: GraphQLString },
    email: { type: GraphQLString },
    tempEmail: { type: GraphQLString },
    password: { type: GraphQLString },
    resetPasswordOtp: { type: GraphQLString },
    gender: { type: GqlUserGenderEnumResponse },
    profileImage: { type: GraphQLString },
    coverImages: { type: new GraphQLList(GraphQLString) },
    role: { type: GqlUserRoleEnumResponse },
    confirmEmail: { type: GraphQLString },
    phone: { type: GraphQLString },
    confirmEmailOTP: { type: GraphQLString },
    oldEmailOTP: { type: GraphQLInt },
    newEmailOTP: { type: GraphQLInt },
    emailOTPExpiration: { type: GraphQLString },
    confirmedAt: { type: GraphQLString },
    changeCredentialsTime: { type: GraphQLString },
    provider: { type: GqlUserProviderEnumResponse },
    freezedAt: { type: GraphQLString },
    freezedBy: { type: GraphQLID },
    restoredAt: { type: GraphQLString },
    restoredBy: { type: GraphQLID },
    twoStepVerification: { type: GqlUserTwoStepVerificationEnumResponse },
    twoStepVerificationOtp: { type: GraphQLString },
    twoStepVerificationOTPExpiration: { type: GraphQLString },
    friends: { type: new GraphQLList(GraphQLID) },
    blockedUsers: { type: new GraphQLList(GraphQLID) },
    createdAt: { type: GraphQLString },
    updatedAt: { type: GraphQLString },
  },
});

export const getUsersGqlResponse = uniformGqlResponse({
  name: "getUsersResponse",
  data: new GraphQLObjectType({
    name: "usersResponse",
    fields: {
      users: {
        type: new GraphQLList(oneUserResponse),
      },
    },
  }),
});
