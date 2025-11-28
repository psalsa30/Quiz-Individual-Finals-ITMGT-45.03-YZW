import React, { useState, useContext } from "react";

import Card from "../../shared/components/UIElements/Card";
import Input from "../../shared/components/FormElements/Input";
import Button from "../../shared/components/FormElements/Button";
import ErrorModal from "../../shared/components/UIElements/ErrorModal";
import LoadingSpinner from "../../shared/components/UIElements/LoadingSpinner";
import {
  VALIDATOR_EMAIL,
  VALIDATOR_MINLENGTH,
  VALIDATOR_REQUIRE,
} from "../../shared/util/validators";
import { useForm } from "../../shared/hooks/form-hook";
import { useHttpClient } from "../../shared/hooks/http-hook";
import { AuthContext } from "../../shared/context/auth-context";
import "./Auth.css";

const Auth = () => {
  const auth = useContext(AuthContext);
  const [isLoginMode, setIsLoginMode] = useState(true);
  const { isLoading, error, sendRequest, clearError } = useHttpClient();

  const [formState, inputHandler, setFormData] = useForm(
    {
      email: {
        value: "",
        isValid: false,
      },
      password: {
        value: "",
        isValid: false,
      },
    },
    false
  );

  const switchModeHandler = () => {
    if (!isLoginMode) {
      // Switching from SIGNUP to LOGIN - remove signup fields
      setFormData(
        {
          ...formState.inputs,
          name: undefined,
          firstName: undefined,
          lastName: undefined,
          mobileNumber: undefined,
        },
        formState.inputs.email.isValid && formState.inputs.password.isValid
      );
    } else {
      // Switching from LOGIN to SIGNUP - add signup fields
      setFormData(
        {
          ...formState.inputs,
          name: {
            value: "",
            isValid: false,
          },
          firstName: {
            value: "",
            isValid: false,
          },
          lastName: {
            value: "",
            isValid: false,
          },
          mobileNumber: {
            value: "",
            isValid: false,
          },
        },
        false
      );
    }
    setIsLoginMode((prevMode) => !prevMode);
  };

  const authSubmitHandler = async (event) => {
    event.preventDefault();

    console.log("--- AUTH SUBMIT HANDLER ---");
    console.log("Is Login Mode:", isLoginMode);
    console.log("Form State:", formState);

    if (isLoginMode) {
      try {
        console.log("Attempting login...");
        const responseData = await sendRequest(
          "http://localhost:5005/api/users/login",
          "POST",
          JSON.stringify({
            email: formState.inputs.email.value,
            password: formState.inputs.password.value,
          }),
          {
            "Content-Type": "application/json",
          }
        );
        console.log("Login successful:", responseData);
        auth.login(responseData.userId);
      } catch (err) {
        console.error("Login failed:", err);
      }
    } else {
      try {
        console.log("Attempting signup...");
        const signupData = {
          name: formState.inputs.name.value,
          firstName: formState.inputs.firstName.value,
          lastName: formState.inputs.lastName.value,
          mobileNumber: formState.inputs.mobileNumber.value,
          email: formState.inputs.email.value,
          password: formState.inputs.password.value,
        };
        console.log("Signup data being sent:", signupData);
        
        const responseData = await sendRequest(
          "http://localhost:5005/api/users/signup",
          "POST",
          JSON.stringify(signupData),
          {
            "Content-Type": "application/json",
          }
        );
        console.log("Signup successful:", responseData);
        auth.login(responseData.user.id);
      } catch (err) {
        console.error("Signup failed:", err);
      }
    }
  };

  return (
    <div className="auth-page">
      <ErrorModal error={error} onClear={clearError} />
      <Card className="authentication">
        {isLoading && <LoadingSpinner asOverlay />}
        <h2>Login Required</h2>
        <hr />
        <form onSubmit={authSubmitHandler}>
          {!isLoginMode && (
            <>
              <Input
                element="input"
                id="name"
                type="text"
                label="Name"
                validators={[VALIDATOR_REQUIRE()]}
                errorText="Please enter a name."
                onInput={inputHandler}
              />
              <Input
                element="input"
                id="firstName"
                type="text"
                label="First Name"
                validators={[VALIDATOR_REQUIRE()]}
                errorText="Please enter your first name."
                onInput={inputHandler}
              />
              <Input
                element="input"
                id="lastName"
                type="text"
                label="Last Name"
                validators={[VALIDATOR_REQUIRE()]}
                errorText="Please enter your last name."
                onInput={inputHandler}
              />
              <Input
                element="input"
                id="mobileNumber"
                type="text"
                label="Mobile Number"
                validators={[VALIDATOR_REQUIRE()]}
                errorText="Please enter your mobile number."
                onInput={inputHandler}
              />
            </>
          )}
          <Input
            element="input"
            id="email"
            type="email"
            label="E-Mail"
            validators={[VALIDATOR_EMAIL()]}
            errorText="Please enter a valid email address."
            onInput={inputHandler}
          />
          <Input
            element="input"
            id="password"
            type="password"
            label="Password"
            validators={[VALIDATOR_MINLENGTH(6)]}
            errorText="Please enter a valid password, at least 6 characters."
            onInput={inputHandler}
          />
          <Button type="submit" disabled={!formState.isValid}>
            {isLoginMode ? "LOGIN" : "SIGNUP"}
          </Button>
        </form>
        <Button inverse onClick={switchModeHandler}>
          SWITCH TO {isLoginMode ? "SIGNUP" : "LOGIN"}
        </Button>
      </Card>
    </div>
  );
};

export default Auth;